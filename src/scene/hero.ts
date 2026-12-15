/**
 * Hero en three.js (fase 1a): el sistema solar visto desde dentro del cinturón
 * de asteroides. Chunk perezoso: solo lo importa src/scripts/hero-boot.ts.
 * Spec: docs/design/2026-11-26-direccion-unsc.md (con el reloj 1 día = 10 s).
 *
 * Tres capas, cada una con su escena y su cámara:
 *   0. Fondo: cielo real de la NASA en el marco eclíptico (skymap.ts, chunk aparte, perezoso).
 *   1. Cielo (ortográfica): sucesos raros (skyEvents.ts): cometas y novas sobre estrellas reales.
 *   2. Sistema solar (perspectiva): Sol, planetas (orbits.ts) y cinturón lejano fijado de antemano.
 *   3. Plano de interacción (ortográfica): rocas con física (sim.ts), las únicas que sienten el cursor.
 * Las rocas del cinturón que se acercan a la cámara se encogen hasta desaparecer
 * justo donde empiezan las de primer plano.
 *
 * Colores: todos salen de tokens.css (--scene-*, --color-*).
 */
import {
  AdditiveBlending,
  BackSide,
  BufferGeometry,
  CircleGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  PointsMaterial,
  Quaternion,
  RingGeometry,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  Vector4,
  WebGLRenderer,
  type Material,
} from 'three';
import { rng } from '../lib/sky';
import { createStorms, STORM } from '../lib/storms';
import { BRIGHT_STARS, starDirection } from '../lib/celestial';
import { CAM_AU, PLANETS, frameElongation, SUN_R, SUN_ROT_DAYS, dayAt, dist, longitude, orbitAngle, size, spinAngle, type Look, type Planet, type PlanetId } from '../lib/orbits';
import {
  BODY_SEED, CAM_H, CME_REACH, CME_REACH_SMALL, FOV, H, HALO_GAP, HALO_REACH, HALO_SCALE_SMALL, NEAR0, NEAR1, SCENE_SEED, STORM_SEED,
  beltCount, cameraTarget, isSmall, rockCount, sceneSeeds,
} from '../lib/hero-view';
import { DEFAULTS, Stepper, createBodies, type Body, type Lane, type Vec2 } from '../lib/sim';
import { SkyScheduler, type SkyEventId } from '../lib/skyEvents';
import type { ZoomHandle } from './zoom';
import type { SkyMap } from './skymap';
import type { RockKit } from './rocks';
import type { PlanetKit } from './planets';

const HERO_DEBUG = import.meta.env.PUBLIC_HERO_DEBUG === '1';

export interface HeroOptions {
  canvas: HTMLCanvasElement;
  /** Contexto WebGL2 ya creado sobre `canvas` (hero-boot.ts lo usa para saber si hay WebGL). */
  context?: WebGL2RenderingContext;
  /** Elemento que recibe el cursor (la sección del hero). */
  host: HTMLElement;
  /** Fecha de arranque (la misma del póster). */
  start: Date;
  /** Apaga los sucesos del cielo (capturas deterministas). */
  still?: boolean;
  /**
   * Con prefers-reduced-motion: un solo cuadro con el estilo de la escena y nada se
   * mueve. Es la vista de los 8 planetas del día (la del final del alejamiento),
   * corrida al área que no tapa el texto. Se vuelve a dibujar solo al redimensionar.
   */
  frozen?: boolean;
  /** Equipo modesto (poca memoria o pocos núcleos): DPR 1. */
  low?: boolean;
  /** Arranca en pausa (el visitante la pidió antes; WCAG 2.2.2). */
  paused?: boolean;
  /** El enfoque de un planeta se soltó solo (el visitante hizo scroll hacia el alejamiento). */
  onFocusReset?: () => void;
  /** Recibe la lectura HUD unas 4 veces por segundo. */
  onReadout?: (r: Readout) => void;
  /** Primer frame dibujado: momento de fundir el canvas sobre el póster. */
  onReady?: () => void;
  /** El contexto WebGL se perdió: hay que volver al póster. */
  onLost?: () => void;
  /** Nombres de los planetas en el idioma de la página (etiquetas al alejarse). */
  names?: Record<string, string>;
}

export interface Readout {
  bodies: number;
  /** Distancia del cuerpo más cercano al cursor (u) y su rapidez (u/s); null sin cursor. */
  nearest: number | null;
  speed: number | null;
  /** Fecha simulada. */
  date: Date;
  lastEvent: SkyEventId | null;
}

export interface HeroHandle {
  destroy(): void;
  /** Dispara un suceso a mano (pruebas). */
  fire(id: SkyEventId): void;
  /** Avance del scroll sobre el hero, 0–1 (alejamiento de la cámara). */
  setProgress(p: number): void;
  /** Pausa o reanuda la animación (botón del HUD, WCAG 2.2.2). En pausa se dibuja el cuadro actual y nada más. */
  setPaused(paused: boolean): void;
  /** Factor del reloj de los planetas sobre la base (1 = 1 día terrestre en 10 s). */
  setSpeed(factor: number): void;
  /** Lleva la cámara a un planeta o al Sol (o de vuelta a la vista general con null). */
  setFocus(id: FocusId | null): void;
  /** Gira la cámara alrededor del planeta enfocado (radianes: azimut y elevación). Sin enfoque no hace nada. */
  orbitBy(dYaw: number, dPitch: number): void;
}

/** Lo que se puede enfocar desde el menú de la escena: un planeta o el Sol (2026-12-15). */
export type FocusId = PlanetId | 'sun';

// Constantes de cámara, halo y semillas: src/lib/hero-view.ts (las comparte el póster calculado).
/** Eje de giro de las manchas (deriva de las regiones activas). */
const Y_AXIS = new Vector3(0, 1, 0);

/**
 * Monta la escena sin bloquear el hilo principal: el armado va por etapas que
 * ceden el turno (pause) y cada escena enlaza sus shaders en su propia tarea.
 * El handle sirve desde ya; lo que llegue antes de terminar se aplica al final.
 */
export function mountHero(o: HeroOptions): HeroHandle {
  let api: HeroHandle | null = null;
  let dead = false;
  let pending = 0;
  let wantPaused: boolean | null = null;
  let wantSpeed: number | null = null;
  let wantFocus: FocusId | null | undefined;
  build(o, () => dead)
    .then((a) => {
      if (dead) return a.destroy();
      api = a;
      if (pending) a.setProgress(pending);
      if (wantPaused != null) a.setPaused(wantPaused);
      if (wantSpeed != null) a.setSpeed(wantSpeed);
      if (wantFocus !== undefined) a.setFocus(wantFocus);
    })
    .catch(() => { if (!dead) o.onLost?.(); });
  return {
    fire: (id) => api?.fire(id),
    setProgress: (p) => { pending = p; api?.setProgress(p); },
    setPaused: (v) => { wantPaused = v; api?.setPaused(v); },
    setSpeed: (f) => { wantSpeed = f; api?.setSpeed(f); },
    setFocus: (id) => { wantFocus = id; api?.setFocus(id); },
    orbitBy: (a, b) => api?.orbitBy(a, b),
    destroy: () => { dead = true; api?.destroy(); },
  };
}

/** Cede el hilo principal entre etapas del armado (scheduler.yield si existe). */
const pause = () =>
  new Promise<void>((r) => {
    const s = (globalThis as { scheduler?: { yield?: () => Promise<void> } }).scheduler;
    if (s?.yield) s.yield().then(r);
    else setTimeout(r, 0);
  });

async function build(o: HeroOptions, dead: () => boolean): Promise<HeroHandle> {
  await pause(); // separa la evaluación del módulo (three.js) de la creación del contexto WebGL
  const { canvas, host } = o;
  const css = getComputedStyle(document.documentElement);
  const tok = (name: string) => css.getPropertyValue(name).trim();
  const col = (name: string) => new Color(tok(name) || '#ff00ff');
  const pal = (name: string) => tok(name).split(/\s+/).filter(Boolean).map((h) => new Color(h));

  const small = isSmall(canvas.clientWidth);
  const N = rockCount(small);
  const BELT = beltCount(small);
  const rand = rng(SCENE_SEED);
  const rr = (a: number, b: number) => a + (b - a) * rand();
  // Todo lo aleatorio del armado, en el mismo orden de siempre (el póster calculado usa las mismas semillas).
  const seeds = sceneSeeds(rand, small);

  const renderer = new WebGLRenderer({ canvas, context: o.context, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.autoClear = false;
  renderer.setClearColor(0x000000, 0);
  await pause();

  const skyScene = new Scene();
  const solar = new Scene();
  const fg = new Scene();
  const cam = new OrthographicCamera(-8, 8, 5, -5, -30, 30);
  const RC = dist(CAM_AU);
  const pcam = new PerspectiveCamera(FOV, 16 / 10, 0.3, 200);

  /** Sombra (lado de noche): un tercio de la luz, con el tono corrido hacia el violeta. */
  const shadeOf = (c: Color) => {
    const h = { h: 0, s: 0, l: 0 };
    c.getHSL(h);
    const dh = ((0.72 - h.h + 1.5) % 1) - 0.5;
    return new Color().setHSL((h.h + 0.07 * Math.sign(dh) * Math.min(1, Math.abs(dh) * 6) + 1) % 1, Math.min(1, h.s * 1.1), h.l * 0.34);
  };

  // Material toon: dos tonos por vértice según de qué lado queda el Sol.
  const sunWorld = { value: new Vector3() };
  const sunOrtho = { value: new Vector3(3, 2, -14) };
  const cel = (sun: { value: Vector3 }, thr = 0) =>
    new ShaderMaterial({
      uniforms: { uSun: sun, uThr: { value: thr }, uA: { value: 1 }, uTint: { value: col('--scene-sun-light') } },
      vertexShader: /* glsl */ `attribute vec3 aLit, aShade; varying vec3 vL, vS, vN, vP;
        void main() { mat4 m = modelMatrix;
          #ifdef USE_INSTANCING
          m = m * instanceMatrix;
          #endif
          vec4 wp = m * vec4(position, 1.); vP = wp.xyz; vN = mat3(m) * normal; vL = aLit; vS = aShade;
          gl_Position = projectionMatrix * viewMatrix * wp; }`,
      // Toon de 3 tonos: día (con tinte cálido del Sol), franja del terminador y noche.
      fragmentShader: /* glsl */ `uniform vec3 uSun, uTint; uniform float uThr, uA; varying vec3 vL, vS, vN, vP;
        void main() { float d = dot(normalize(vN), normalize(uSun - vP));
          vec3 day = mix(vL, vL * uTint, 0.22);
          if (d > uThr + 0.82) day = mix(day, uTint, 0.18);
          vec3 c = d > uThr + 0.18 ? day : d > uThr - 0.04 ? mix(vS, vL, 0.55) : vS;
          gl_FragColor = vec4(c, uA);
          #include <colorspace_fragment>
        }`,
    });
  const celSolar = cel(sunWorld);
  // Las rocas se desvanecen al alejarse la cámara (uA); con alfa 1 se ven igual que opacas.
  const celRock = cel(sunOrtho, -0.12);
  celRock.transparent = true;
  const ink = new MeshBasicMaterial({ side: BackSide, color: col('--scene-ink') });
  const rockInk = new MeshBasicMaterial({ side: BackSide, color: col('--scene-ink'), transparent: true });

  const setPal = (g: BufferGeometry, fn: (n: Vector3) => Color) => {
    const p = g.attributes.position!;
    const L: number[] = [];
    const S: number[] = [];
    const n = new Vector3();
    for (let i = 0; i < p.count; i++) {
      n.fromBufferAttribute(p, i).normalize();
      const c = fn(n);
      const sh = shadeOf(c);
      L.push(c.r, c.g, c.b);
      S.push(sh.r, sh.g, sh.b);
    }
    g.setAttribute('aLit', new Float32BufferAttribute(L, 3));
    g.setAttribute('aShade', new Float32BufferAttribute(S, 3));
    return g;
  };
  const hull = (mesh: Mesh, k: number, mat: Material = ink) => {
    const h = new Mesh(mesh.geometry, mat);
    h.scale.setScalar(k);
    mesh.add(h);
    return mesh;
  };

  // ---------- Sol y planetas ----------
  // Sol: granulación que hierve, oscurecimiento del limbo, manchas que giran con él,
  // y una corona con llamaradas en un plano que siempre mira a la cámara. Toon por
  // bandas (sin bloom ni posproceso): la luz se dibuja, no se simula en pantalla.
  const sunTime = { value: 0 };
  const NOISE = /* glsl */ `
    float h3(vec3 p) { p = fract(p * 0.3183099 + .1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float n3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
      return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
                 mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
    float fbm(vec3 p) { float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * n3(p); p *= 2.03; a *= .5; } return s; }`;
  const spots = seeds.spots.map(([x, y, z]) => new Vector3(x, y, z).normalize());
  // Regiones activas que se mueven: cada mancha deriva en longitud con su propio ritmo (además del
  // giro del Sol), como la rotación diferencial vista de cerca.
  const spotDrift = seeds.spotDrift;
  // Tormentas (src/lib/storms.ts): arcos, fulguraciones y CME programados en CPU; aquí solo uniforms.
  const storms = createStorms(rng(STORM_SEED));
  const uLoops = { value: Array.from({ length: STORM.loops }, () => new Vector4(0, -1, 0, 0)) };
  const uCme = { value: new Vector4() };
  const uFlare = { value: new Vector4(0, 0, 1, 0) };
  const uGlow = { value: 1 };
  const uCmeMax = { value: 2 };
  const sunMat = new ShaderMaterial({
    uniforms: {
      uTime: sunTime,
      uSpots: { value: spots },
      uFlare,
    },
    vertexShader: /* glsl */ `varying vec3 vO, vV;
      void main() { vO = normalize(position); vV = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    // Sol naranja estilizado (licencia artística, ver /credits: desde el espacio el Sol es blanco), con
    // la física del realista: núcleo amarillo-naranja que baja a un naranja profundo en el borde,
    // oscurecimiento del limbo de Eddington-Barbier (u = 0.6), granulación que hierve, fáculas y
    // manchas con umbra y penumbra. Regiones activas (plages) que laten alrededor de las manchas y
    // fulguraciones: destello breve de dos cintas junto a una mancha (uFlare = dirección, intensidad).
    fragmentShader: /* glsl */ `uniform float uTime; uniform vec3 uSpots[5]; uniform vec4 uFlare; varying vec3 vO, vV;
      ${NOISE}
      vec3 h33(vec3 p) {
        p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6)));
        return fract(sin(p) * 43758.5453);
      }
      // distancias F1 y F2 a puntos de celda que orbitan (la convección cambia sin saltos)
      vec2 vor(vec3 x, float t) {
        vec3 i = floor(x), f = fract(x);
        float d1 = 8., d2 = 8.;
        for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int k = -1; k <= 1; k++) {
          vec3 g = vec3(float(k), float(y), float(z));
          vec3 o = h33(i + g);
          vec3 r = g + .5 + .45 * sin(t + 6.2831 * o) - f;
          float d = dot(r, r);
          if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
        }
        return vec2(sqrt(d1), sqrt(d2));
      }
      void main() {
        float mu = clamp(vV.z, 0., 1.);                       // 1 al centro del disco, 0 en el limbo
        // convección que hierve: celdas de Voronoi animadas sobre coordenadas deformadas con fbm (domain
        // warping), carriles oscuros naranja-rojizo entre celdas brillantes, vetas de plasma que serpentean
        // (fbm crestado) y grano fino. Contraste alto, como los diagramas clásicos del sistema solar.
        vec3 w = vec3(fbm(vO * 2.6 + uTime * .035), fbm(vO * 2.6 + 5.2 - uTime * .03), fbm(vO * 2.6 + 9.1 + uTime * .04));
        float fine0 = fbm(vO * 34. + w * 3. + uTime * .08), fine = fine0;
        float big = fbm(vO * 1.7 + w * 1.5 - uTime * .02);   // manchas grandes más oscuras y más calientes
        vec2 v = vor(vO * 6.5 + (w - .5) * 3.4, uTime * .3);
        float cell = smoothstep(.0, .65, v.y - v.x + .12 * (fine0 - .5));  // 0 en los carriles, 1 dentro de la celda
        float rv = 1. - abs(2. * fbm(vO * 4.2 + w * 2.8 + vec3(uTime * .05, 0., -uTime * .03)) - 1.);
        float vein = pow(rv, 7.);
        float heat = (cell * (.55 + .45 * (1. - v.x)) * (.7 + .6 * fine) + vein * .5) * (.68 + .75 * big);
        vec3 c = mix(vec3(.45, .05, .003), vec3(1., .34, .04), smoothstep(.05, .6, heat));
        c = mix(c, vec3(1., .66, .2), smoothstep(.62, 1.15, heat));
        // limbo: más oscuro y rojizo hacia el borde (Eddington-Barbier, u = 0.6)…
        float I = (1. - .6 * (1. - sqrt(mu)));
        c *= mix(vec3(.62, .4, .3), vec3(1.), I);
        // …con un filo amarillo brillante y un poco de bruma justo en el borde
        c += vec3(1., .62, .16) * pow(1. - mu, 5.) * .75;
        // distancia de cuerda al centro de cada mancha: dot() tan cerca de 1 pierde precisión en mediump
        // y las manchas salen poligonales
        float sp = 9., act = 0.;
        vec3 o = normalize(vO);
        float sn = fbm(vO * 22.) - .5;
        for (int i = 0; i < 5; i++) {
          float d = length(o - uSpots[i]);
          sp = min(sp, d + .02 * sn * (1. + .5 * float(i - 2)));     // manchas irregulares, no círculos
          // plage: brillo irregular alrededor de cada mancha, que late a su ritmo
          act += (1. - smoothstep(.08, .24, d)) * (.6 + .4 * sin(uTime * (.5 + .13 * float(i)) + float(i) * 2.1));
        }
        c += vec3(.22, .1, .02) * act * smoothstep(.45, .75, fbm(vO * 18. + uTime * .05));
        float pen = 1. - smoothstep(.075, .095, sp), umb = 1. - smoothstep(.048, .06, sp);
        c *= mix(1., mix(.45, .12, umb), pen);
        // fulguración: núcleo cegador y dos cintas que se separan mientras dura
        if (uFlare.w > 0.) {
          float fd = length(o - uFlare.xyz);
          float sep = .02 + .05 * (1. - uFlare.w);
          vec3 ax = normalize(cross(uFlare.xyz, abs(uFlare.y) > .9 ? vec3(1., 0., 0.) : vec3(0., 1., 0.)));  // en los polos, otro eje
          float across = dot(o - uFlare.xyz, ax);
          float rib = exp(-pow((abs(across) - sep) / .012, 2.)) * (1. - smoothstep(.03, .09, fd));
          float core = exp(-fd * fd / .002);
          float fil = .6 + .8 * fbm(vO * 60. + uTime);
          c += vec3(1., .86, .55) * (core * 2.2 + rib * 1.6 * fil + exp(-fd * fd / .03) * .7) * uFlare.w;
        }
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  });
  const sunMesh = new Mesh(new SphereGeometry(SUN_R, 72, 48), sunMat);
  // Opaca: tapa órbitas y rocas que pasan detrás del Sol, igual que el disco.
  // Halo (única excepción a «sin bloom», 2026-12-01): radio corto y caída rápida.
  // Alcance HALO_REACH radios solares; uScale > 1 lo encoge (móvil y cerca de la placa).
  // uPulse = 0 con prefers-reduced-motion: sin pulso y sin hervor.
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const haloScale = { value: small ? HALO_SCALE_SMALL : 1 };
  const haloPulse = { value: reduceMotion.matches ? 0 : 1 };
  const onReduce = () => { haloPulse.value = reduceMotion.matches ? 0 : 1; };
  reduceMotion.addEventListener('change', onReduce);
  // Corona naranja (aditiva) que respira y pulsa con cada fulguración, espículas, llamaradas que suben y
  // se disuelven, arcos magnéticos (loops) que crecen, brillan y colapsan, y CME: una burbuja de plasma
  // de tres partes (frente brillante, cavidad oscura, núcleo) que sale del borde y se desvanece.
  // Todo procedural en el plano que mira a la cámara, sin partículas. Halo, llamaradas y arcos terminan
  // en HALO_REACH (con uScale); solo la CME pasa de ahí, hasta uCmeMax (fitHalo: nunca a la placa).
  const coronaMat = new ShaderMaterial({
    uniforms: { uTime: sunTime, uScale: haloScale, uPulse: haloPulse, uLoops, uCme, uCmeMax, uGlow },
    vertexShader: /* glsl */ `varying vec2 vU; void main() { vU = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: /* glsl */ `uniform float uTime, uScale, uPulse, uCmeMax, uGlow; uniform vec4 uLoops[${STORM.loops}], uCme; varying vec2 vU;
      ${NOISE}
      void main() {
        float r0 = length(vU) * 2.1;                          // en radios solares, sin encoger
        // bajo el disco: la esfera opaca lo tapa, pero con perspectiva su silueta no cae justo en r = 1;
        // pintar un poco hacia dentro evita una media luna sin corona en el limbo
        if (r0 < .9) discard;
        float r = 1. + (r0 - 1.) * uScale;                    // uScale > 1 lo encoge
        float t = max(r - 1., 0.) / ${(HALO_REACH - 1).toFixed(2)};
        float a = atan(vU.y, vU.x);
        vec3 c = vec3(0.);
        if (t < 1.) {
          vec3 ring = vec3(cos(a), sin(a), 0.) * 2.2;
          // corona: respira con un periodo de ~9 s y pulsa con las fulguraciones; el limbo siempre brilla más
          float breath = 1. + .12 * uPulse * sin(uTime * .7);
          float rays = .75 + .5 * fbm(ring * .7 + vec3(0., 0., uTime * .05));          // serpentinas
          float k = exp(-t * 5.5 / breath) * (1. - t) * rays * breath * (1. + .5 * (uGlow - 1.));
          c = vec3(1., .4, .07) * k * .36;
          // espículas: un borde fino que hierve
          float sp = fbm(ring * 3. + vec3(0., 0., uTime * .3));
          c += vec3(1., .36, .05) * smoothstep(.45, .75, sp) * (1. - smoothstep(0., .07, t)) * .35 * uGlow;
          // llamaradas: 11 sectores, cada uno con su ciclo de 9–17 s; en cada ciclo ~7 de cada 10
          // encienden (altura, inclinación y forma nuevas): la lengua sube, se deshilacha y se disuelve.
          // Se evalúan el sector propio y los vecinos para que una lengua inclinada no se corte
          float h = max(r - 1., 0.);                          // altura sobre el limbo, en radios
          float s = a / 6.2831853 * 11.;
          float fl = 0., base = 0.;
          for (int j = -1; j <= 1; j++) {
            float id = floor(s) + float(j);
            float m = mod(id, 11.);                           // ±π caen en el mismo sector
            float sd = h3(vec3(m, 4.1, 9.7)), sd2 = h3(vec3(m, 1.3, 2.9));
            float cyc = uTime * (.06 + .05 * sd) + sd2;
            float life = fract(cyc), k3 = h3(vec3(m, floor(cyc), 5.5)), k4 = h3(vec3(floor(cyc), m, 8.3));
            float on = step(.3, k3);                          // ~7 de cada 10 ciclos encienden
            float H = (.18 + .38 * k4) * smoothstep(0., .5, life);
            float fade = on * smoothstep(0., .1, life) * (1. - smoothstep(.5, 1., life));
            float u = h / max(H, .001);                       // 0 en la base, 1 en la punta
            float x = s - (id + .5 + (k4 - .5) * .5);
            x -= (k3 - .65) * 2.5 * h + .03 * sin(h * 11. - uTime * .8 + sd * 6.);
            float w = (.1 + .12 * sd2) * (1. - .6 * clamp(u, 0., 1.));
            float body = (1. - smoothstep(.25, 1., abs(x) / w)) * (1. - smoothstep(.55, 1., u));
            float n = fbm(vec3(x * 4., h * 7. - uTime * .5, floor(cyc) * 3.1 + sd * 17.));
            float q = body * max(smoothstep(.35, .75, n + .2 * (1. - u)), .7 * (1. - u) * (1. - u)) * fade * (1. - .6 * clamp(u, 0., 1.));
            fl += q * (.55 + .7 * n);                         // filamentos: brillo desigual por dentro
            base += q * (1. - clamp(u, 0., 1.));
          }
          fl = min(fl, 1.) * (.8 + .4 * n3(vec3(a * 2., uTime * .25, 3.)));  // intensidad que varía
          c += mix(vec3(.7, .12, .02), vec3(1., .45, .08), clamp(base, 0., 1.)) * fl * 1.05;
          // arcos magnéticos: elipse (en ángulo × altura) apoyada en el limbo; el plasma corre por el tubo
          float lp = 0., hot = 0.;
          for (int i = 0; i < ${STORM.loops}; i++) {
            vec4 L = uLoops[i];
            if (L.y < 0.) continue;
            float da = mod(a - L.x + 3.14159, 6.28318) - 3.14159;
            if (abs(da) > L.w * 1.3) continue;
            float lf = L.y;
            float HL = L.z * smoothstep(0., .35, lf) * (1. - .6 * smoothstep(.72, 1., lf));   // crece y colapsa
            float br = smoothstep(0., .12, lf) * (1. - smoothstep(.78, 1., lf));
            float peak = smoothstep(.3, .5, lf) * (1. - smoothstep(.5, .72, lf));
            vec2 e = vec2(da / L.w, h / max(HL, .01));
            float er = length(e), ph = atan(e.y, abs(e.x) + .0001);
            // dos o tres hebras finas y deshilachadas, no un tubo macizo
            float n = n3(vec3(ph * 4. - uTime * 1.6 * sign(e.x), er * 3., L.x * 13.));
            float tube = 0.;
            for (int k = 0; k < 3; k++) {
              float off = (float(k) - 1.) * .09 + .03 * sin(ph * 6. + float(k) * 2. + uTime * .7);
              float th = .045 + .02 * h3(vec3(L.x, float(k), 2.));
              tube += (1. - smoothstep(th * .3, th, abs(er - 1. - off))) * (.5 + .5 * h3(vec3(L.x * 3., float(k), 7.)));
            }
            tube = tube * (.35 + .65 * smoothstep(.15, .75, n)) + .3 * exp(-abs(er - 1.) / .18);  // hebras + resplandor
            tube *= smoothstep(0., .015, h) * (1. - .45 * e.y);  // nace del borde; la cima, más tenue
            float v = tube * br * (1. + .8 * peak);
            lp += v;
            hot += v * peak;
          }
          c += mix(vec3(.9, .24, .03), vec3(1., .62, .22), clamp(hot, 0., 1.)) * min(lp, 1.4) * .8;
        }
        // CME: frente brillante que se expande, cavidad oscura y núcleo, con filamentos; avanza en radios
        // sin encoger y se desvanece del todo antes de uCmeMax
        if (uCme.w > 0. && r0 < uCmeMax) {
          float p = uCme.y;
          vec2 dir = vec2(cos(uCme.x), sin(uCme.x));
          vec2 q = vU * 2.1;
          float front = 1. + (uCmeMax - .95) * pow(p, .75);
          float Rb = ((front - 1.) * .55 + .08) * uCme.z;
          vec2 cc = dir * (front - Rb);
          float d = length(q - cc) / Rb;
          float side = dot(normalize(q - cc + 1e-4), dir);
          float n = fbm(vec3(q * 5. - dir * p * 4., uTime * .4));
          // frente difuso y ancho con filamentos radiales; núcleo tenue detrás de la cavidad
          float rad = fbm(vec3(atan(q.y - cc.y, q.x - cc.x) * 5., p * 2., 7.));
          float shell = (1. - smoothstep(0., .3 + .2 * n, abs(d - .95 - .1 * rad))) * smoothstep(-.5, .5, side);
          shell += .25 * (1. - smoothstep(.0, .95, d)) * smoothstep(0., .8, side);   // velo dentro del frente
          float core = .6 * exp(-pow(length(q - dir * (front - Rb * 1.3)) / (Rb * .3), 2.));
          float fade = smoothstep(0., .06, p) * (1. - smoothstep(.45, 1., p)) * (1. - smoothstep(uCmeMax - .15, uCmeMax, r0));
          float cme = (shell * (.35 + 1.1 * n * rad) + core * (.3 + .8 * n)) * fade;
          c += mix(vec3(1., .32, .05), vec3(1., .6, .2), clamp(shell * fade, 0., 1.)) * cme * 1.6;
        }
        if (c.r + c.g + c.b < .003) discard;
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const corona = new Mesh(new PlaneGeometry(SUN_R * 4.2, SUN_R * 4.2), coronaMat);
  corona.renderOrder = -1;
  // Tormentas: copia el estado del programador a los uniforms (cada cuadro; con reduced-motion el
  // reloj del Sol no avanza y todo queda quieto). La fulguración cae en la mancha que mejor se ve.
  let flareId = -1;
  /** Punto del clic (espacio del Sol) para la próxima fulguración. */
  let manualDir: Vector3 | null = null;
  /**
   * Clic en el Sol: rayo desde la cámara contra la esfera (radio con 4 % de margen). Devuelve el
   * punto en espacio del Sol, μ (coseno con la vista: 0 en el limbo) y el ángulo en el plano de la corona.
   */
  const hitRay = new Vector3(), hitP = new Vector3(), hitQ = new Quaternion();
  const sunHit = (clientX: number, clientY: number) => {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    hitRay.set(((clientX - r.left) / r.width) * 2 - 1, 1 - ((clientY - r.top) / r.height) * 2, 0.5).unproject(pcam).sub(pcam.position).normalize();
    const o = pcam.position, R = SUN_R * 1.04;
    const b = o.dot(hitRay), c = o.lengthSq() - R * R, disc = b * b - c;
    if (disc < 0) return null;
    const tHit = -b - Math.sqrt(disc);
    if (tHit <= 0) return null;
    hitP.copy(hitRay).multiplyScalar(tHit).add(o).normalize();
    const mu = Math.max(0, -hitP.dot(hitRay));
    const cam = hitP.clone().applyQuaternion(hitQ.copy(pcam.quaternion).invert());
    const local = hitP.clone().applyQuaternion(hitQ.copy(sunMesh.quaternion).invert());
    return { local, mu, angle: Math.atan2(cam.y, cam.x) };
  };
  const toCam = new Vector3(), sDir = new Vector3();
  const stormStep = (dt: number) => {
    const st = storms.update(sunTime.value);
    if (haloPulse.value) spots.forEach((s, i) => s.applyAxisAngle(Y_AXIS, spotDrift[i]! * dt));
    for (let i = 0; i < STORM.loops; i++) uLoops.value[i]!.fromArray(st.loops, i * 4);
    uCme.value.fromArray(st.cme);
    uGlow.value = st.glow;
    if (st.flareId !== flareId) {
      flareId = st.flareId;
      if (manualDir) { uFlare.value.set(manualDir.x, manualDir.y, manualDir.z, st.flare); manualDir = null; return; }
      toCam.copy(pcam.position).normalize();
      let best = -2;
      for (const s of spots) {
        const f = sDir.copy(s).applyQuaternion(sunMesh.quaternion).dot(toCam);
        if (f > best) { best = f; uFlare.value.set(s.x, s.y, s.z, 0); }
      }
      // junto a la mancha, no encima
      sDir.set(uFlare.value.x + rr(-0.06, 0.06), uFlare.value.y + rr(-0.06, 0.06), uFlare.value.z + rr(-0.06, 0.06)).normalize();
      uFlare.value.set(sDir.x, sDir.y, sDir.z, 0);
    }
    uFlare.value.w = st.flare;
  };
  solar.add(corona, sunMesh);
  await pause();

  const looks: Record<Look, (n: Vector3, P: Color[]) => Color> = {
    smooth: (n, P) => (Math.abs(n.y) < 0.12 ? P[1]! : P[0]!),
    bands: (n, P) => P[Math.abs(Math.floor((n.y * 0.5 + 0.5 + 0.03 * Math.sin(n.x * 9 + n.z * 7)) * 9)) % P.length]!,
    mottled: (n, P) => (Math.sin(n.x * 11 + 1) * Math.sin(n.y * 13 + 2) * Math.sin(n.z * 12) > 0.3 ? P[1]! : P[0]!),
    earth: (n, P) =>
      Math.abs(n.y) > 0.9 ? P[2]! : Math.sin(n.x * 4.1 + 0.6) * Math.cos(n.z * 3.7 - 1) + 0.5 * Math.sin(n.y * 6 + n.x * 5) > 0.42 ? P[1]! : P[0]!,
    mars: (n, P) => (Math.abs(n.y) > 0.92 ? P[2]! : Math.sin(n.x * 3.3 + 2) * Math.cos(n.z * 4.4) + 0.4 * Math.sin(n.y * 5) > 0.5 ? P[1]! : P[0]!),
  };

  // Sin líneas de trayectoria desde 2026-12-14 (pedido de Jalil): solo los planetas.
  interface Placed { p: Planet; r: number; axis: Group; spin: Mesh; ring: Mesh | null }
  const placed: Placed[] = [];
  for (const p of PLANETS) {
    const P = pal(`--scene-pal-${p.id}`);
    const spot = p.spot ? { c: col(`--scene-spot-${p.id}`), at: new Vector3(0.75, -0.35, 0.56).normalize() } : null;
    const r = size(p.R);
    const geo = setPal(new SphereGeometry(1, 40, 28), (n) => (spot && n.dot(spot.at) > 0.955 ? spot.c : looks[p.look](n, P)));
    const spin = hull(new Mesh(geo, celSolar), 1 + Math.min(0.2, 0.012 / r));
    const axis = new Group();
    axis.add(spin);
    axis.rotation.z = MathUtils.degToRad(p.tilt);
    axis.scale.setScalar(r);
    let ringMesh: Mesh | null = null;
    if (p.ring) {
      const [a, b] = pal(`--scene-ring-${p.id}`);
      const rg = new RingGeometry(1.3, 2.25, 56, 3);
      const pos = rg.attributes.position!;
      const c: number[] = [];
      for (let i = 0; i < pos.count; i++) {
        const d = Math.hypot(pos.getX(i), pos.getY(i));
        const k = (d > 1.72 && d < 1.86) || d > 2.05 ? b! : a!;
        c.push(k.r, k.g, k.b);
      }
      rg.setAttribute('color', new Float32BufferAttribute(c, 3));
      const ring = new Mesh(rg, new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }));
      ring.rotation.x = Math.PI / 2;
      axis.add(ring);
      ringMesh = ring;
    }
    const R = dist(p.a);
    solar.add(axis);
    placed.push({ p, r: R, axis, spin, ring: ringMesh });
    await pause();
  }

  let seconds = 0;
  /**
   * Reloj de los planetas (2026-12-13): segundos «de base» (1 día terrestre = 10 s). Avanza con el factor que
   * elige el visitante (src/lib/time-scale.ts); el cinturón, las rocas y el cielo siguen el tiempo real.
   */
  let planetSec = 0;
  let speed = 1;
  /** Longitud eclíptica de la cámara (grados); la fija frameJupiter. */
  let camLon = 0;

  /**
   * Gira la cámara sobre su órbita (sin moverla de radio ni cambiar el FOV) para
   * encuadrar a Júpiter a la izquierda del Sol con la regla de frameElongation
   * (tope 90 % de la elongación visible, un radio de margen con la placa).
   * La fase que resulta es la física (sin α = r_cam/r_J · sin ε).
   */
  const JUP = placed.find((q) => q.p.id === 'jupiter')!;
  const jp = new Vector3(), toSun = new Vector3(), toJ = new Vector3();
  const plateEl = host.querySelector<HTMLElement>('.hero__plate');
  /** w × fh: el marco (lo que abarca el FOV); hc: alto del canvas (el marco es su franja superior). */
  const frameJupiter = (w: number, fh: number, hc: number) => {
    const c = canvas.getBoundingClientRect();
    const b = plateEl?.getBoundingClientRect();
    const plate = b && b.width ? { x: b.left - c.left, y: b.top - c.top, w: b.width, h: b.height } : null;
    const pxPerUnit = fh / 2 / Math.tan(MathUtils.degToRad(FOV / 2));
    const rJ = size(JUP.p.R);
    // e = 0: Júpiter detrás del Sol; e > 0 lo corre hacia la izquierda de la pantalla.
    const probe = (e: number) => {
      jp.set(JUP.r * Math.sin(Math.PI + e), 0, JUP.r * Math.cos(Math.PI + e));
      toJ.copy(jp).sub(pcam.position);
      const eps = toSun.copy(pcam.position).negate().angleTo(toJ);
      const r = (rJ / toJ.length()) * pxPerUnit;
      jp.project(pcam);
      const y = ((1 - jp.y) / 2) * hc;
      return { eps, inside: Math.abs(jp.x) <= 1 && y >= 0 && y <= fh, x: ((jp.x + 1) / 2) * w, y, r };
    };
    const e = frameElongation(probe, plate);
    // θ = −(L − camLon) ⇒ camLon = L + θ
    camLon = longitude(JUP.p, dayAt(o.start, planetSec)) + MathUtils.radToDeg(Math.PI + e);
  };

  const placePlanets = () => {
    const d = dayAt(o.start, planetSec);
    for (const q of placed) {
      const th = orbitAngle(q.p, d, camLon);
      q.axis.position.set(q.r * Math.sin(th), 0, q.r * Math.cos(th));
      q.spin.rotation.y = spinAngle(q.p, d);
    }
    sunMesh.rotation.y = (-2 * Math.PI * d) / SUN_ROT_DAYS;
  };

  // ---------- rocas: esfera deformada con cráteres ----------
  interface Crater { c: Vector3; R: number; d: number }
  const lump = (seed: number, detail: number, craters: Crater[]) => {
    const surf = (n: Vector3, out: Vector3) => {
      let k = 1 + 0.2 * Math.sin(n.x * 3.1 + seed) * Math.cos(n.y * 2.7 - seed * 1.3) + 0.1 * Math.sin(n.z * 5.3 + seed * 2.1);
      for (const cr of craters) {
        const x = Math.acos(Math.min(1, n.dot(cr.c))) / cr.R;
        if (x < 1.6) k += x < 1 ? -cr.d * (1 - x * x) + 0.25 * cr.d * x ** 6 : 0.25 * cr.d * Math.exp(-(((x - 1) / 0.22) ** 2));
      }
      return out.copy(n).multiplyScalar(k);
    };
    const g = new IcosahedronGeometry(1, detail);
    const p = g.attributes.position!;
    const nm = g.attributes.normal!;
    const n = new Vector3(), t1 = new Vector3(), t2 = new Vector3(), a = new Vector3(), b = new Vector3(), c = new Vector3(), q = new Vector3();
    const e = 0.02;
    const tone: number[] = [];
    for (let i = 0; i < p.count; i++) {
      n.fromBufferAttribute(p, i).normalize();
      t1.set(n.y, -n.x, 0);
      if (t1.lengthSq() < 1e-4) t1.set(0, n.z, -n.y);
      t1.normalize();
      t2.crossVectors(n, t1);
      // Normales de la misma función de superficie: la sombra toon dibuja la media luna del cráter.
      surf(n, a);
      surf(q.copy(n).addScaledVector(t1, e).normalize(), b);
      surf(q.copy(n).addScaledVector(t2, e).normalize(), c);
      b.sub(a);
      c.sub(a);
      q.crossVectors(b, c).normalize();
      if (q.dot(n) < 0) q.negate();
      p.setXYZ(i, a.x, a.y, a.z);
      nm.setXYZ(i, q.x, q.y, q.z);
      tone.push(craters.some((cr) => Math.acos(Math.min(1, n.dot(cr.c))) / cr.R < 0.82) ? 0.62 : 1); // suelo del cráter más oscuro
    }
    const lit = col('--scene-rock');
    const sh = shadeOf(lit);
    const L: number[] = [];
    const S: number[] = [];
    for (const k of tone) {
      L.push(lit.r * k, lit.g * k, lit.b * k);
      S.push(sh.r * k, sh.g * k, sh.b * k);
    }
    g.setAttribute('aLit', new Float32BufferAttribute(L, 3));
    g.setAttribute('aShade', new Float32BufferAttribute(S, 3));
    return g;
  };

  // ---------- cinturón lejano: animación fijada ----------
  const beltGeo = lump(3.3, 1, []);
  const beltMesh = new InstancedMesh(beltGeo, celSolar, BELT);
  const beltInk = new InstancedMesh(beltGeo, ink, BELT);
  beltMesh.frustumCulled = beltInk.frustumCulled = false;
  // En un grupo: el alejamiento lo oculta entero, y las rocas de Blender reemplazan a estas dentro.
  const beltGroup = new Group();
  beltGroup.add(beltInk, beltMesh);
  solar.add(beltGroup);
  let realBelt: ReturnType<RockKit['belt']> | null = null;
  const belt = seeds.belt.map((b) => ({ ...b, ax: new Vector3(...b.ax).normalize(), sq: new Vector3(...b.sq) }));
  const M = new Matrix4(), Q = new Quaternion(), V = new Vector3(), SC = new Vector3();
  const placeBelt = () => {
    for (let i = 0; i < BELT; i++) {
      const b = belt[i]!;
      const th = b.th - b.w * seconds;
      V.set(b.r * Math.sin(th), b.y, b.r * Math.cos(th));
      const k = b.size * MathUtils.smoothstep(V.distanceTo(pcam.position), NEAR0, NEAR1);
      Q.setFromAxisAngle(b.ax, b.spin * seconds);
      M.compose(V, Q, SC.copy(b.sq).multiplyScalar(k));
      if (realBelt) { realBelt.set(i, M); continue; }
      beltMesh.setMatrixAt(i, M);
      M.compose(V, Q, SC.multiplyScalar(1 + (0.012 / Math.max(k, 0.012)) * 0.9));
      beltInk.setMatrixAt(i, M);
    }
    if (realBelt) realBelt.commit();
    else beltMesh.instanceMatrix.needsUpdate = beltInk.instanceMatrix.needsUpdate = true;
  };

  await pause();

  // ---------- sucesos del cielo ----------
  const text = col('--color-text');
  const primaryMix = text.clone().lerp(col('--color-primary'), 0.5);
  const streakMat = () =>
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uColor: { value: new Color() }, uAlpha: { value: 0 } },
      vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: /* glsl */ `uniform vec3 uColor; uniform float uAlpha; varying vec2 vUv;
        void main() { float a = vUv.x * vUv.x * (1. - abs(vUv.y - .5) * 2.); gl_FragColor = vec4(uColor, a * uAlpha); }`,
    });
  const plane = new PlaneGeometry(1, 1).translate(-0.5, 0, 0);
  const disc = new CircleGeometry(1, 20);
  const dotMat = () => new MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0 });
  const nova = new Mesh(disc, dotMat());
  const comet = new Group();
  const cTail = new Mesh(plane, streakMat());
  const cHead = new Mesh(disc, dotMat());
  comet.add(cTail, cHead);
  cHead.scale.setScalar(0.07);
  cTail.scale.set(2, 0.55, 1);
  for (const m of [nova, comet]) {
    m.position.z = -8;
    m.visible = false;
    skyScene.add(m);
  }
  const uni = (m: Mesh) => (m.material as ShaderMaterial).uniforms;
  const basic = (m: Mesh) => m.material as MeshBasicMaterial;

  let W = 16;
  let clock = 0;
  let lastEvent: SkyEventId | null = null;
  const sched = new SkyScheduler();
  const active: { comet?: { t0: number }; nova?: { t0: number; star: number; rise: number; hold: number; tau: number; peak: number } } = {};

  /** Posición en la capa del cielo (ortográfica) de una estrella real, o null si queda fuera del marco. */
  const NV = new Vector3();
  const starAt = (i: number) => {
    const s = BRIGHT_STARS[i]!;
    const [x, y, z] = starDirection(s.ra, s.dec, camLon);
    NV.set(x, y, z).multiplyScalar(pcam.far * 0.5).add(pcam.position).project(pcam);
    if (NV.z >= 1 || Math.abs(NV.x) > 0.95 || Math.abs(NV.y) > 0.95) return null;
    NV.z = 0;
    NV.unproject(cam); // mismo marco (setViewOffset) en las dos cámaras
    return { x: NV.x, y: NV.y };
  };

  function fire(id: SkyEventId) {
    const t0 = clock;
    if (id === 'comet') {
      lastEvent = id;
      active.comet = { t0 };
      comet.position.set(rr(-0.4, 0.1) * W, rr(0.15, 0.42) * H, -8);
      // La cola apunta lejos del Sol.
      cTail.rotation.z = Math.atan2(sunOrtho.value.y - comet.position.y, sunOrtho.value.x - comet.position.x);
      basic(cHead).color.copy(text);
      uni(cTail).uColor!.value.copy(primaryMix);
    } else {
      // Sobre una estrella real que esté en el marco; si no hay ninguna, no pasa nada.
      const sn = id === 'supernova';
      const seen = BRIGHT_STARS.map((_, i) => i).filter((i) => starAt(i));
      if (!seen.length) return;
      lastEvent = id;
      const star = seen[Math.floor(rand() * seen.length)]!;
      active.nova = { t0, star, rise: sn ? 2 : 1.5, hold: sn ? 20 : 0, tau: sn ? 25 : 12, peak: sn ? 1 : 0.85 };
      nova.scale.setScalar(sn ? 0.12 : 0.07);
      basic(nova).color.copy(text);
    }
  }

  function sky(dt: number) {
    clock += dt;
    if (!o.still) for (const id of sched.tick(dt)) fire(id);
    const c = active.comet;
    comet.visible = !!c;
    if (c) {
      const t = clock - c.t0;
      const env = Math.min(1, t / 6, Math.max(0, (49 - t) / 8));
      if (t >= 49) delete active.comet;
      else {
        basic(cHead).opacity = 0.9 * env;
        uni(cTail).uAlpha!.value = 0.55 * env;
        comet.position.x += 0.012 * dt;
      }
    }
    const n = active.nova;
    nova.visible = !!n;
    if (n) {
      const t = clock - n.t0;
      const k = t < n.rise ? t / n.rise : t < n.rise + n.hold ? 1 : Math.exp(-(t - n.rise - n.hold) / n.tau);
      // Sigue a su estrella aunque la cámara se aleje con el scroll.
      const at = starAt(n.star);
      if (t > n.rise + n.hold + 4 * n.tau) delete active.nova;
      else if (!at) nova.visible = false;
      else {
        nova.position.set(at.x, at.y, -8);
        basic(nova).opacity = n.peak * k;
      }
    }
  }

  // ---------- plano de interacción ----------
  const well = new Mesh(new RingGeometry(0.1, 0.14, 32), new MeshBasicMaterial({ color: col('--color-primary') }));
  well.visible = false;
  fg.add(well);
  // Carriles y tamaños: sceneSeeds (más abajo en pantalla = más cerca = más grande y más rápida).
  const lanes: Lane[] = seeds.lanes;
  const sizes: number[] = seeds.sizes;
  const params = { ...DEFAULTS };
  let bodies: Body[] = [];
  let stepper: Stepper | null = null;
  const rockMeshes: Mesh[] = [];

  // Geometría de las rocas (lo más caro del armado), de dos en dos entre pausas.
  const rockGeos: BufferGeometry[] = [];
  for (let i = 0; i < N; i++) {
    const craters = seeds.craters[i]!.map((k) => ({ c: new Vector3(...k.c).normalize(), R: k.R, d: k.d }));
    rockGeos.push(lump(i * 7.3, 4, craters));
    if (i % 2) await pause();
  }

  const makeRocks = () => {
    params.width = W;
    bodies = createBodies(N, BODY_SEED, params, lanes);
    stepper = new Stepper(bodies, params);
    bodies.forEach((b, i) => {
      const s = sizes[i]!;
      const m = hull(new Mesh(rockGeos[i]!, celRock), 1 + 0.022 / s, rockInk);
      m.scale.set(b.axes[0] * s, b.axes[1] * s, b.axes[2] * s);
      fg.add(m);
      rockMeshes.push(m);
      if (rockKit) useRealRock(m, i);
    });
  };

  // ---------- cielo real (chunk aparte) ----------
  // Se pide después del primer cuadro, en tiempo libre (el LCP ya pasó). Con reduced-motion
  // (frozen) va la imagen estática y no se baja el lector KTX2.
  let skyMap: SkyMap | null = null;
  let skyAsked = false;
  const loadSky = () => {
    if (skyAsked) return;
    skyAsked = true;
    const go = () => {
      if (dead()) return;
      import('./skymap')
        .then(({ createSkyMap }) => {
          if (dead()) return;
          skyMap = createSkyMap({
            renderer, small, still: !!o.frozen, bg: col('--color-bg'),
            onLoad: () => {
              canvas.dataset.sky = 'ready'; // señal para las pruebas
              if (!running) draw();
            },
          });
        })
        .catch(() => {}); // sin cielo: se queda el fondo oscuro
    };
    if (o.frozen || !('requestIdleCallback' in window)) setTimeout(go, 0);
    else requestIdleCallback(go, { timeout: 2000 });
  };

  /** Luz del Sol para los materiales realistas: el tinte del estilo toon, 70 % hacia el blanco (≈ 5800 K). */
  const realSun = () => col('--scene-sun-light').lerp(new Color(1, 1, 1), 0.7);

  // ---------- asteroides de Blender (chunk aparte) ----------
  // Solo en la escena animada, en tiempo libre después del primer cuadro: primero se ven las
  // rocas procedurales de color plano y luego se cambian por las del GLB (meshopt + KTX2).
  let rockKit: RockKit | null = null;
  let rockMat: ShaderMaterial | null = null;
  const useRealRock = (m: Mesh, i: number) => {
    m.geometry = rockKit!.geos[i % rockKit!.geos.length]!;
    m.material = rockMat!;
    for (const c of m.children) c.visible = false; // sin el contorno de tinta del estilo toon
  };
  const loadRocks = () => {
    const go = () =>
      import('./rocks')
        .then(({ loadRocks: load }) => load(renderer))
        .then((kit) => {
          if (dead()) return kit.dispose();
          rockKit = kit;
          const tint = realSun();
          realBelt = kit.belt(BELT, kit.material(sunWorld, tint));
          beltGroup.remove(beltMesh, beltInk);
          beltGroup.add(...realBelt.meshes);
          rockMat = kit.material(sunOrtho, tint);
          rockMeshes.forEach(useRealRock);
          canvas.dataset.rocks = 'ready'; // señal para las pruebas
          if (!running) draw();
        })
        .catch(() => {}); // sin GLB: se quedan las procedurales
    if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 3000 });
    else setTimeout(go, 0);
  };

  // ---------- planetas con texturas reales (chunk aparte) ----------
  // Igual que las rocas: color plano primero y la textura KTX2 cuando llega; solo en la escena animada.
  let planetKit: PlanetKit | null = null;
  const loadPlanetTex = () => {
    const go = () =>
      import('./planets')
        .then(({ loadPlanets }) =>
          loadPlanets(renderer, {
            small, sun: sunWorld, tint: realSun(),
            targets: placed.map((q) => ({ id: q.p.id, a: q.p.a, spin: q.spin, ring: q.ring, radius: () => q.axis.scale.x })),
          }),
        )
        .then((kit) => {
          if (dead()) return kit.dispose();
          planetKit = kit;
          canvas.dataset.planets = 'ready'; // señal para las pruebas
          if (!running) draw();
        })
        .catch(() => {}); // sin texturas: se quedan los colores planos
    if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 3000 });
    else setTimeout(go, 0);
  };

  // Solo para revisar materiales y sacar capturas: en un build con PUBLIC_HERO_DEBUG=1 (el de producción
  // lo elimina). window.__heroDebug.focus('earth', 4) → a 4 radios, con el lado de día a la vista.
  // En `astro dev` no sirve: el worker del lector KTX2 solo funciona empaquetado.
  let debugCam: (() => void) | null = null;
  if (HERO_DEBUG) {
    const at = new Vector3(), dir = new Vector3();
    (window as unknown as { __heroDebug: unknown }).__heroDebug = {
      focus(id: string, radii = 4, side = 0.6) {
        const q = placed.find((x) => x.p.id === id);
        if (!q) return;
        debugCam = () => {
          q.axis.getWorldPosition(at);
          const r = q.axis.scale.x;
          // entre el Sol y un costado: se ve el día, el terminador y algo de noche
          dir.copy(at).negate().normalize().applyAxisAngle(new Vector3(0, 1, 0), side).add(new Vector3(0, 0.25, 0)).normalize();
          pcam.position.copy(at).addScaledVector(dir, r * radii);
          pcam.near = r * 0.2;
          pcam.lookAt(at);
          pcam.updateProjectionMatrix();
        };
        draw();
      },
      off() { debugCam = null; },
    };
  }

  // ---------- enfoque de un planeta (menú del hero, 2026-12-13) ----------
  /** Duración del viaje de la cámara (s). */
  const FOCUS_S = 1.4;
  const basePos = new Vector3(), baseQuat = new Quaternion();
  let baseNear = 0.3;
  let focusId: FocusId | null = null;
  let focusT = 1;
  const fromPos = new Vector3(), fromQuat = new Quaternion();
  let fromNear = 0.3;
  const fAt = new Vector3(), fDir = new Vector3(), fPos = new Vector3(), fQuat = new Quaternion();
  const UP = new Vector3(0, 1, 0);
  const fSide = new Vector3();
  /** Órbita del visitante alrededor del planeta enfocado (arrastre o botones; 2026-12-14). */
  let orbitYaw = 0, orbitPitch = 0;
  const PITCH_MAX = 1.2;
  const orbitBy = (dYaw: number, dPitch: number) => {
    if (!focusId) return;
    orbitYaw += dYaw;
    orbitPitch = Math.min(PITCH_MAX, Math.max(-PITCH_MAX, orbitPitch + dPitch));
    host.dataset.orbit = `${orbitYaw.toFixed(2)},${orbitPitch.toFixed(2)}`;
    if (!running) draw();
  };
  /** Pose de destino: a unos radios del planeta, entre el Sol y un costado (se ve el día y el terminador). */
  const focusPose = (id: FocusId) => {
    const tanV = Math.tan(MathUtils.degToRad(FOV / 2));
    const ndcR = small ? 0.38 : 0.24;
    let r: number, radii: number;
    if (id === 'sun') {
      // El Sol (2026-12-15): de frente, desde el lado de la cámara de siempre, con la corona y sus bucles dentro.
      fAt.set(0, 0, 0);
      r = SUN_R;
      radii = (small ? 0.95 : 0.55) / (ndcR * tanV);
      fDir.copy(basePos).normalize().applyAxisAngle(UP, orbitYaw);
    } else {
      const q = placed.find((x) => x.p.id === id)!;
      q.axis.getWorldPosition(fAt);
      r = q.axis.scale.x;
      // Tamaño en pantalla fijo (fracción del alto del marco), con los anillos de Saturno dentro.
      radii = (q.ring ? 2.4 : 1.1) / (ndcR * tanV);
      fDir.copy(fAt).negate().normalize().applyAxisAngle(UP, 0.6 + orbitYaw).add(new Vector3(0, 0.25, 0)).normalize();
    }
    // elevación: se gira sobre el eje horizontal perpendicular a la vista (acotada para no pasar por los polos)
    fSide.crossVectors(UP, fDir).normalize();
    fDir.applyAxisAngle(fSide, -orbitPitch);
    fPos.copy(fAt).addScaledVector(fDir, r * radii);
    pcam.position.copy(fPos);
    pcam.lookAt(fAt);
    // En pantalla ancha el planeta va arriba a la derecha: lejos de la placa del texto y encima de la franja de evidencia.
    // El Sol, más grande, un poco más al centro y más abajo (la corona no se corta arriba).
    if (!small) {
      const ox = id === 'sun' ? 0.42 : 0.5, oy = id === 'sun' ? 0.3 : 0.5;
      pcam.rotateY(Math.atan(ox * tanV * pcam.aspect));
      pcam.rotateX(-Math.atan(oy * tanV));
    }
    fQuat.copy(pcam.quaternion);
    return r * 0.2;
  };
  const ease = (t: number) => t * t * (3 - 2 * t);
  /** Después de zoom.update: pone la cámara en la pose de enfoque (o en el viaje de ida y vuelta). */
  const applyFocus = () => {
    if (!focusId && focusT >= 1) return;
    if (!zoom) { pcam.position.copy(basePos); pcam.quaternion.copy(baseQuat); pcam.near = baseNear; }
    let toNear = pcam.near;
    if (focusId) toNear = focusPose(focusId);
    else { fPos.copy(pcam.position); fQuat.copy(pcam.quaternion); }
    const k = ease(focusT);
    pcam.position.lerpVectors(fromPos, fPos, k);
    pcam.quaternion.slerpQuaternions(fromQuat, fQuat, k);
    pcam.near = fromNear + (toNear - fromNear) * k;
    pcam.updateProjectionMatrix();
    pcam.updateMatrixWorld();
    corona.quaternion.copy(pcam.quaternion);
  };
  let fitted: [number, number] | null = null;
  const setFocus = (id: FocusId | null) => {
    if (id === focusId) return;
    fromPos.copy(pcam.position); fromQuat.copy(pcam.quaternion); fromNear = pcam.near;
    // Con el Sol enfocado no hay placa cerca: halo y CME completos; al salir, los que dejó fitHalo.
    if (id === 'sun' && focusId !== 'sun') { fitted = [haloScale.value, uCmeMax.value]; haloScale.value = small ? HALO_SCALE_SMALL : 1; uCmeMax.value = small ? CME_REACH_SMALL : CME_REACH; }
    else if (id !== 'sun' && focusId === 'sun' && fitted) { [haloScale.value, uCmeMax.value] = fitted; fitted = null; }
    focusId = id;
    orbitYaw = 0; orbitPitch = 0;
    host.dataset.orbit = '0.00,0.00';
    host.classList.toggle('is-focused', !!id);
    // en pausa o sin animación, el viaje es instantáneo
    focusT = running && !paused && haloPulse.value ? 0 : 1;
    host.dataset.focused = id ?? '';
    if (id) { cursor = null; host.style.cursor = ''; }
    if (!running) draw();
  };

  let cursor: Vec2 | null = null;
  /** Rocas con física: 1 en el cinturón, 0 cuando la cámara ya salió (y su simulación se detiene). */
  const rockFade = () => 1 - MathUtils.smoothstep(prog, 0.04, 0.22);
  const draw = () => {
    placePlanets();
    planetKit?.update(planetSec);
    if (beltGroup.visible) placeBelt();
    const fade = rockFade();
    celRock.uniforms.uA!.value = rockInk.opacity = fade;
    if (rockMat) rockMat.uniforms.uA!.value = fade;
    bodies.forEach((b, i) => {
      const m = rockMeshes[i]!;
      m.visible = fade > 0;
      m.position.set(b.r.x, b.r.y, 0);
      m.quaternion.set(b.q[1], b.q[2], b.q[3], b.q[0]);
    });
    well.visible = !!cursor && fade > 0;
    if (cursor) well.position.set(cursor.x, cursor.y, 5);
    zoom?.update(prog);
    applyFocus();
    if (HERO_DEBUG) debugCam?.();
    renderer.setScissorTest(false);
    renderer.clear();
    if (frameH < ch) {
      renderer.setScissorTest(true);
      renderer.setScissor(0, ch - frameH, cw, frameH);
    }
    skyMap?.render(pcam, camLon);
    renderer.render(skyScene, cam);
    renderer.clearDepth();
    renderer.render(solar, pcam);
    renderer.clearDepth();
    if (!focusId) renderer.render(fg, cam); // enfocado: las rocas de primer plano estorban
  };

  const readout = () => {
    let best: Body | null = null;
    let bd = Infinity;
    if (cursor) for (const b of bodies) {
      const d = Math.hypot(b.r.x - cursor.x, b.r.y - cursor.y);
      if (d < bd) { bd = d; best = b; }
    }
    o.onReadout?.({
      bodies: rockFade() > 0 ? bodies.length : 0, // fuera del cinturón no hay rocas simuladas
      nearest: best ? bd : null,
      speed: best ? Math.hypot(best.v.x, best.v.y) : null,
      date: new Date(o.start.getTime() + (planetSec / 10) * 864e5),
      lastEvent,
    });
  };

  /**
   * El halo nunca entra a la placa: si su borde quedaría a menos de HALO_GAP px,
   * se encoge (uScale) hasta cumplirlo; si ni así cabe, se reduce a las llamaradas.
   * Requiere V = centro del Sol ya proyectado.
   */
  const fitHalo = (w: number, fh: number, hc: number) => {
    const base = small ? HALO_SCALE_SMALL : 1;
    const c = canvas.getBoundingClientRect();
    const b = plateEl?.getBoundingClientRect();
    const cmeCap = small ? CME_REACH_SMALL : CME_REACH;
    const sx = ((V.x + 1) / 2) * w, sy = ((1 - V.y) / 2) * hc;
    const px = (fh / 2 / Math.tan(MathUtils.degToRad(FOV / 2))) * (SUN_R / pcam.position.length());
    host.dataset.sun = `${sx.toFixed(1)},${sy.toFixed(1)},${px.toFixed(1)}`; // centro y radio en px del canvas (pruebas)
    if (!b || !b.width) { haloScale.value = base; uCmeMax.value = cmeCap; return; }
    const x0 = b.left - c.left, y0 = b.top - c.top;
    const d = Math.hypot(Math.max(x0 - sx, 0, sx - (x0 + b.width)), Math.max(y0 - sy, 0, sy - (y0 + b.height)));
    const room = d - HALO_GAP - px; // px libres más allá del disco
    const need = (HALO_REACH - 1) * px; // alcance del halo fuera del disco con uScale = 1
    haloScale.value = room <= 0 ? 8 : Math.max(base, need / room);
    // la CME puede pasar del halo, pero nunca entra a la placa (ni a HALO_GAP de ella)
    uCmeMax.value = room <= 0 ? 1 : Math.min(cmeCap, 1 + room / px);
  };

  /**
   * Marco: el FOV abarca la franja superior de fh px del canvas (cw × ch). En móvil,
   * al cargar, es la franja de 440 px de siempre (--hero-frame0) y el resto del
   * canvas no se dibuja (scissor); al alejarse crece hasta el alto visible (zoom.ts).
   */
  let cw = 1, ch = 1, frameH = 1, frame0 = 1;
  const setFrame = (fh: number) => {
    frameH = fh;
    W = (H * cw) / fh;
    cam.left = -W / 2;
    cam.right = W / 2;
    cam.top = H / 2;
    cam.bottom = -H / 2;
    pcam.aspect = cw / fh;
    for (const c of [cam, pcam]) {
      if (fh < ch) c.setViewOffset(cw, fh, 0, 0, cw, ch);
      else c.clearViewOffset();
      c.updateProjectionMatrix();
    }
  };
  const target0 = new Vector3();

  const fit = (paint = true) => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    const f0 = parseFloat(getComputedStyle(canvas).getPropertyValue('--hero-frame0'));
    cw = w;
    ch = h;
    frame0 = f0 > 0 ? Math.min(f0, h) : h;
    const dpr = Math.min(devicePixelRatio, o.low ? 1 : small ? 1.5 : 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    setFrame(frame0);
    params.width = W;
    pcam.position.set(0, CAM_H, RC);
    // El Sol queda a la derecha, lejos del texto.
    target0.set(...cameraTarget(w, frame0));
    pcam.near = 0.3;
    pcam.far = 200;
    pcam.lookAt(target0);
    pcam.updateProjectionMatrix();
    pcam.updateMatrixWorld();
    frameJupiter(w, frame0, h);
    basePos.copy(pcam.position); baseQuat.copy(pcam.quaternion); baseNear = pcam.near;
    corona.quaternion.copy(pcam.quaternion);
    V.set(0, 0, 0).project(pcam);
    fitHalo(w, frame0, h);
    if (focusId === 'sun') { fitted = [haloScale.value, uCmeMax.value]; haloScale.value = small ? HALO_SCALE_SMALL : 1; uCmeMax.value = small ? CME_REACH_SMALL : CME_REACH; }
    // Luz desde el Sol en pantalla y algo de lado (no desde atrás), para que se lea día y noche en cada roca.
    sunOrtho.value.set((V.x * W) / 2, H / 2 - (((1 - V.y) / 2) * h * H) / frame0, -4);
    if (!stepper) makeRocks();
    zoom?.resize();
    if (paint) draw();
  };

  // ---------- alejamiento con el scroll: src/scene/zoom.ts, chunk aparte que baja al primer scroll ----------
  let prog = 0;
  let zoom: ZoomHandle | null = null;
  let zoomLoading = false;
  const loadZoom = () => {
    zoomLoading = true;
    return import('./zoom')
      .then(({ createZoom }) => {
        zoom = createZoom({
          pcam, solar, corona, canvas, target0, RC, CAM_H, small,
          names: o.names ?? {},
          planets: placed.map((q) => ({ id: q.p.id, size: size(q.p.R), obj: q.axis })),
          belt: [beltGroup],
          rock: col('--scene-rock'),
          frame: () => ({ w: cw, h: ch, f0: frame0 }),
          setFrame,
          frozen: o.frozen ? o.host.querySelector<HTMLElement>('.hero__inner') : null,
          make: { Vector3, Points, PointsMaterial, BufferGeometry, Float32BufferAttribute },
        });
        zoom.resize();
        draw();
      })
      .catch(() => { zoomLoading = false; });
  };

  // ---------- bucle ----------
  let visible = true;
  let running = false;
  let prev = 0;
  let tick = 0;
  let raf = 0;
  let ready = false;
  let paused = !!o.paused;
  const loop = (ms: number) => {
    if (!visible || document.hidden) { running = false; return; }
    const t = ms / 1000;
    const dt = Math.min(t - prev, 0.05);
    prev = t;
    seconds += dt;
    planetSec += dt * speed;
    if (focusT < 1) focusT = Math.min(1, focusT + dt / FOCUS_S);
    if (haloPulse.value) sunTime.value = t; // con reduced-motion el Sol queda quieto
    stormStep(dt);
    if (o.frozen) {
      // Congelada: un cuadro y el bucle se detiene (resize y visibilidad lo vuelven a pintar).
      sky(0);
      draw();
      running = false;
      if (!ready) { ready = true; o.onReady?.(); loadSky(); }
      return;
    }
    if (rockFade() > 0 && !focusId) stepper?.advance(dt, cursor); // fuera del cinturón la simulación no corre
    sky(dt);
    draw();
    if (!ready) { ready = true; o.onReady?.(); loadSky(); loadPlanetTex(); loadRocks(); }
    if (++tick % 15 === 0) readout();
    if (paused) { running = false; readout(); return; } // en pausa: este cuadro y se detiene
    raf = requestAnimationFrame(loop);
  };
  const start = () => {
    if (running || !visible || document.hidden) return;
    running = true;
    prev = performance.now() / 1000;
    raf = requestAnimationFrame(loop);
  };

  // Los controles de la página (enlaces, botones, la placa del texto) tienen prioridad sobre el Sol.
  const onUi = (e: Event) => e.target instanceof Element && !!e.target.closest('a, button, input, select, textarea, summary, label, output, .hero__plate, .real__panel, .hero__hud, .ev-mini');
  // Arrastre con el planeta enfocado: la cámara gira a su alrededor. Con el dedo solo cuenta el gesto
  // horizontal (el vertical sigue siendo scroll: touch-action pan-y en el CSS).
  let drag: { id: number; x: number; y: number; moved: boolean } | null = null;
  let dragged = false;
  const onDown = (e: PointerEvent) => {
    if (!focusId || onUi(e) || (e.pointerType === 'mouse' && e.button !== 0)) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
    dragged = false;
    host.setPointerCapture?.(e.pointerId);
    if (e.pointerType === 'mouse') { e.preventDefault(); host.style.cursor = 'grabbing'; }
  };
  const onDrag = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.x = e.clientX; drag.y = e.clientY;
    if (Math.abs(dx) + Math.abs(dy) > 0) { drag.moved = true; dragged = true; }
    orbitBy(-dx * 0.008, e.pointerType === 'touch' ? 0 : dy * 0.006);
  };
  const onUp = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    drag = null;
    host.releasePointerCapture?.(e.pointerId);
    host.style.cursor = focusId ? 'grab' : '';
  };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    if (focusId) { if (!drag) { const want = onUi(e) ? '' : 'grab'; if (host.style.cursor !== want) host.style.cursor = want; } return; }
    const r = canvas.getBoundingClientRect();
    cursor = { x: ((e.clientX - r.left) / r.width - 0.5) * W, y: (0.5 - (e.clientY - r.top) / frameH) * H };
    // mano sobre el Sol (solo escritorio, solo si reacciona)
    const want = haloPulse.value && !onUi(e) && sunHit(e.clientX, e.clientY) ? 'pointer' : '';
    if (host.style.cursor !== want) host.style.cursor = want;
  };
  const onLeave = () => { cursor = null; host.style.cursor = ''; };
  // Clic o toque en el Sol: una tormenta desde ese punto (src/lib/storms.ts, con cooldown). Sin
  // preventDefault: el scroll y el teclado siguen igual. Con reduced-motion no hace nada.
  const onSunClick = (e: MouseEvent) => {
    if (dragged) { dragged = false; return; } // el clic que cierra un arrastre no es un clic en el Sol
    if (!haloPulse.value || onUi(e) || (focusId && focusId !== 'sun')) return; // con el Sol enfocado también hay tormentas
    const hit = sunHit(e.clientX, e.clientY);
    if (!hit) return;
    if (storms.trigger(sunTime.value, hit.angle, hit.mu)) {
      manualDir = hit.local;
      // para pruebas: cuántas reacciones y la última (μ, ángulo)
      host.dataset.sunReaction = String((Number(host.dataset.sunReaction) || 0) + 1);
      host.dataset.sunHit = `${hit.mu.toFixed(2)},${hit.angle.toFixed(2)}`;
    }
  };
  const onVis = () => start();
  const onLost = (e: Event) => { e.preventDefault(); cancelAnimationFrame(raf); running = false; o.onLost?.(); };
  if (!o.frozen) {
    host.addEventListener('pointermove', onMove);
    host.addEventListener('pointerleave', onLeave);
    host.addEventListener('pointerdown', onDown);
    host.addEventListener('pointermove', onDrag);
    host.addEventListener('pointerup', onUp);
    host.addEventListener('pointercancel', onUp);
    host.addEventListener('click', onSunClick);
  }
  document.addEventListener('visibilitychange', onVis);
  canvas.addEventListener('webglcontextlost', onLost);
  const io = new IntersectionObserver(([e]) => { visible = !!e?.isIntersecting; if (visible) start(); });
  const ro = new ResizeObserver(() => fit());

  // Shaders: con KHR_parallel_shader_compile se enlazan fuera del hilo principal
  // (compileAsync espera sin bloquear); sin la extensión, cada escena en su tarea.
  fit(false);
  placePlanets();
  if (o.frozen) {
    prog = 1; // sin rocas ni cinturón: la vista de los 8 planetas
    await loadZoom();
  }
  for (const [sc, cm] of [[skyScene, cam], [solar, pcam], [fg, cam]] as const) {
    await renderer.compileAsync(sc, cm);
    await pause();
  }
  io.observe(host);
  ro.observe(canvas);
  if (plateEl) ro.observe(plateEl); // la placa cambia de alto al reacomodar el texto
  if (!dead()) {
    fit();
    readout();
    start();
  }

  return {
    fire,
    setProgress(p: number) {
      prog = Math.min(1, Math.max(0, p));
      if (prog > 0.1 && focusId) { setFocus(null); o.onFocusReset?.(); }
      if (prog > 0 && !zoom && !zoomLoading) loadZoom();
      if (!running) draw(); // pausado (p. ej. pestaña oculta): el siguiente frame ya sale bien
    },
    setPaused(v: boolean) {
      paused = v;
      if (!v) start();
    },
    setSpeed(f: number) {
      speed = Math.min(20, Math.max(0.1, f));
      host.dataset.timeSpeed = String(speed);
    },
    setFocus,
    orbitBy,
    destroy() {
      zoom?.destroy();
      skyMap?.dispose();
      rockKit?.dispose();
      planetKit?.dispose();
      cancelAnimationFrame(raf);
      running = false;
      io.disconnect();
      ro.disconnect();
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerleave', onLeave);
      host.removeEventListener('pointerdown', onDown);
      host.removeEventListener('pointermove', onDrag);
      host.removeEventListener('pointerup', onUp);
      host.removeEventListener('pointercancel', onUp);
      host.removeEventListener('click', onSunClick);
      document.removeEventListener('visibilitychange', onVis);
      canvas.removeEventListener('webglcontextlost', onLost);
      reduceMotion.removeEventListener('change', onReduce);
      for (const s of [skyScene, solar, fg]) s.traverse((x) => {
        const m = x as Mesh;
        m.geometry?.dispose();
        const mat = m.material as Material | Material[] | undefined;
        (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((k) => k.dispose());
      });
      renderer.dispose();
    },
  };
}

