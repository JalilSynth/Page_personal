/**
 * Portada 3D de «Un cafecito riquito riquito» (cafetería ficticia, sitio de muestra). Corre en un worker
 * (src/scene/cafecito-worker.ts, con OffscreenCanvas) o, si el navegador no lo permite, en la página; en ambos casos
 * se pide después de `load` y de un momento ocioso, con movimiento permitido y WebGL2. Sin DOM.
 *
 * - Modelos: taza, platón ovalado, cuernito y migajas hechos por script en Blender (tools/blender/cafecito.py), GLB
 *   cuantizado sin meshopt (src/lib/glb.ts; así el chunk no carga el decodificador) y texturas WebP de 512 px
 *   calculadas con numpy: cerámica esmaltada con motas, esmalte avena con hilo caramelo y corteza horneada.
 * - Café: un disco con shader propio. La «simulación» es analítica y barata: remolino alrededor del chorro, ruido de
 *   flujo que desplaza las coordenadas (advección falsa), crema atigrada, mancha de leche que pasa de círculo a
 *   corazón (SDF) con orilla ondulada, anillos del vertido, ondas donde cae el chorro y menisco con brillo.
 * - Chorro de leche: cilindro abierto que se adelgaza hacia abajo, con un vaivén en el vértice.
 * - Cuernito recién horneado, quieto en el platón junto a la taza, con un brillo de mantequilla y vapor suave.
 * - Canela al final: unos cientos de puntos que caen sobre el corazón (posición calculada en el vértice a partir del
 *   avance, sin estado: al subir, regresan) y, en el café, una máscara de espolvoreado que crece con el avance.
 * - Vapor: planos con ruido, muy tenues (tres de la taza, dos del cuernito).
 * - Look de estudio (studio-look.ts): AgX, hemisférica + luz principal, sombras de contacto horneadas, entorno PMREM
 *   que entra con la primera interacción (o a los 8 s).
 *
 * Sin bucle permanente: draw() dibuja un cuadro y dice si hace falta otro (suavizado del scroll o el chorro todavía
 * moviéndose). Importa de 'three/src/Three.js' para que el chunk se recorte aparte.
 */
import {
  AgXToneMapping,
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  Texture,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Material,
} from 'three/src/Three.js';
import { readGlb } from '../lib/glb';
import { ASPECT, CINNAMON, CROISSANT_POSE, FOV, PLATE, cameraAt, grainStart, innerRadiusAt, liquidY, pourAt } from '../lib/cafecito-cup';
import { addMicroRelief, studioEnvironment } from './studio-look';

const ASSETS = '/models/cafecito/v1/';

export interface CafecitoOptions {
  /** El canvas de la página o, en el worker, su OffscreenCanvas. */
  canvas: HTMLCanvasElement | OffscreenCanvas; context: WebGL2RenderingContext; small: boolean;
  /** Cede el hilo entre etapas (leer el GLB, crear el renderer, subir cada textura, compilar): sin tareas largas. */
  pause: () => Promise<void>;
  /** En el worker se compila de una vez (bloquea solo al worker); en la página, sin bloquear (compileAsync). */
  syncCompile?: boolean;
}
export interface CafecitoScene {
  /** Dibuja hacia el avance `target` (0–1); devuelve true si necesita otro cuadro. */
  draw(target: number, now: number): boolean;
  /** Tamaño en CSS px del canvas y devicePixelRatio (en el worker no hay DOM: los manda la página). */
  resize(w: number, h: number, dpr: number): void;
  /** Entorno de estudio (reflejos de softbox); se llama una vez, cuando ya hubo interacción. */
  studio(): Promise<void>;
  dispose(): void;
}

const NOISE = /* glsl */ `
  float h21(vec2 hp) { hp = fract(hp * vec2(123.34, 456.21)); hp += dot(hp, hp + 45.32); return fract(hp.x * hp.y); }
  float vn(vec2 np) { vec2 cell = floor(np), fr = fract(np); fr = fr * fr * (3. - 2. * fr);
    return mix(mix(h21(cell), h21(cell + vec2(1, 0)), fr.x), mix(h21(cell + vec2(0, 1)), h21(cell + vec2(1, 1)), fr.x), fr.y); }
  float fbm(vec2 fp) { float sum = 0., amp = .57; for (int oct = 0; oct < 3; oct++) { sum += amp * vn(fp); fp = fp * 2.03 + 17.1; amp *= .5; } return sum; }`; // 3 octavas: barato con GPU por software

const COFFEE_VERT = /* glsl */ `
  varying vec2 vQ; varying vec3 vW;
  void main() { vQ = position.xy; vec4 worldP = modelMatrix * vec4(position, 1.); vW = worldP.xyz; gl_Position = projectionMatrix * viewMatrix * worldP; }`;

/*
 * Café (en orden): 1) flujo: remolino alrededor de donde cae el chorro + ruido que corre (advección barata, sin
 * simular); 2) crema clara al centro, atigrada, oscura contra la pared; 3) mientras llena, la leche se hunde y aclara
 * la crema alrededor del chorro; 4) mancha de leche como SDF que pasa de círculo a corazón (SDF de corazón de Inigo
 * Quilez: punta en (0, 0), lóbulos hacia +y = al fondo), con orilla ondulada, anillos del vertido y halo tostado;
 * 5) canela: grano fino (una celda de ~1 px) y nubecitas, más al centro, que crecen con uDust; 6) ondas del chorro
 * y menisco contra la pared, que solo mueven la normal; 7) luz difusa suave + brillo y Fresnel.
 */
const COFFEE_FRAG = /* glsl */ `
  uniform float uT, uFoam, uHeart, uFlow, uStream, uDust; uniform vec2 uPour; uniform vec3 uLight;
  varying vec2 vQ; varying vec3 vW;
  ${NOISE}
  float dot2(vec2 dv) { return dot(dv, dv); }
  float sdHeart(vec2 sp) { sp.x = abs(sp.x);
    if (sp.y + sp.x > 1.) return sqrt(dot2(sp - vec2(.25, .75))) - sqrt(2.) / 4.;
    return sqrt(min(dot2(sp - vec2(0., 1.)), dot2(sp - .5 * max(sp.x + sp.y, 0.)))) * sign(sp.x - sp.y); }
  mat2 rot(float ang) { float ca = cos(ang), sa = sin(ang); return mat2(ca, -sa, sa, ca); }
  void main() {
    vec2 cQ = vQ; float cR = length(cQ);
    if (cR > 1.) discard;
    vec2 pourD = cQ - uPour; float pourL = length(pourD);
    vec2 flowQ = uPour + rot(uFlow * 1.7 * exp(-pourL * 2.4) * (.7 + .3 * sin(uT * .8))) * pourD;
    flowQ += (vec2(fbm(cQ * 2.5 + vec2(uT * .22, 0.)), fbm(cQ * 2.5 + vec2(3.1, -uT * .22))) - .5) * (.05 + .2 * uFlow);
    float tiger = fbm(flowQ * 7. + 4.);
    vec3 col = mix(vec3(.5, .22, .07), vec3(.22, .08, .025), smoothstep(.05, .85, cR + (tiger - .5) * .4));
    col = mix(col, vec3(.05, .018, .007), smoothstep(.82, .98, cR));
    col = mix(col, vec3(.62, .4, .22), uStream * .5 * exp(-pourL * 5.));
    float heartR = mix(.08, .66, uFoam);
    vec2 heartQ = (flowQ - vec2(0., .03)) / heartR;
    float milkD = mix(length(heartQ) - 1., sdHeart(heartQ * .58 + vec2(0., .55)) / .58, uHeart);
    milkD += (fbm(flowQ * 9. + uT * .4) - .5) * .14 * (.25 + uFlow);
    float milk = step(.001, uFoam) * (1. - smoothstep(-.05, .05, milkD));
    float rings = .5 + .5 * sin(milkD * 30. - uT * 1.5 * uFlow);
    vec3 milkC = mix(vec3(.95, .88, .76), vec3(.86, .7, .52), smoothstep(-.4, 0., milkD) * .55 * rings);
    col = mix(col, mix(col, vec3(.42, .2, .08), .7), step(0., milkD) * (1. - smoothstep(0., .2, milkD)) * min(uFoam * 3., 1.));
    col = mix(col, milkC, milk);
    float dustGrain = h21(floor(cQ * 190.)), dustCloud = fbm(cQ * 3.4 + 11.);
    float dustCover = smoothstep(.95, .15, cR) * (.55 + .45 * dustCloud);
    float dustAmt = uDust * dustCover * (.3 * smoothstep(.3, .8, dustCloud) + .7 * step(1. - uDust * .7 * dustCover, dustGrain));
    col = mix(col, vec3(.36, .13, .05) * (.8 + .4 * dustGrain), min(dustAmt, 1.) * .8);
    float wav = sin(pourL * 70. - uT * 14.) * exp(-pourL * 6.) * uStream;
    vec2 slope = pourD / (pourL + 1e-3) * wav * .3 + cQ * smoothstep(.86, .98, cR) * .9;
    vec3 surfN = normalize(vec3(slope.x, 1., -slope.y));
    vec3 viewD = normalize(cameraPosition - vW), lightD = normalize(uLight), halfD = normalize(lightD + viewD);
    float diff = .6 + .4 * max(dot(surfN, lightD), 0.);
    float spec = pow(max(dot(surfN, halfD), 0.), 140.) * .9 + pow(1. - max(dot(surfN, viewD), 0.), 5.) * .3;
    col = col * diff + vec3(1., .94, .86) * spec;
    gl_FragColor = vec4(col, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

const STEAM_VERT = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const STEAM_FRAG = /* glsl */ `
  uniform float uT, uSeed, uAmt; varying vec2 vUv;
  ${NOISE}
  void main() {
    float sway = vUv.x - .5 - .14 * sin(vUv.y * 5. + uT * .9 + uSeed) * vUv.y;
    float puff = fbm(vec2(vUv.x * 3. + uSeed, vUv.y * 2.4 - uT * .35));
    float veil = smoothstep(.2, 0., abs(sway)) * smoothstep(0., .25, vUv.y) * smoothstep(1., .5, vUv.y) * smoothstep(.35, .75, puff);
    gl_FragColor = vec4(vec3(1., .96, .9), veil * uAmt * .2);
    #include <colorspace_fragment>
  }`;

/* Canela: cada grano es un cuadrito de frente a la cámara (4 vértices con la misma posición; aCorner los abre en el
   shader: así no hace falta Points). position = (x, h, z): dónde cae en el disco del café (radio 1) y su altura
   relativa; aGrain = (arranque, tamaño en el mundo). Sale de una columna angosta sobre el centro de la taza, se abre
   hasta su lugar y baja con aceleración; se ve solo mientras cae y se funde al tocar la espuma (lo que queda lo pinta
   la máscara del café). Mismas cuentas que grainFall y grainPos en src/lib/cafecito-cup.ts. */
const GRAIN_VERT = /* glsl */ `
  uniform float uP, uY, uR, uScale; attribute vec2 aGrain; attribute vec2 aCorner; varying float vA; varying float vS; varying vec2 vC;
  void main() {
    float fallK = clamp((uP - aGrain.x) / ${CINNAMON.fall.toFixed(3)}, 0., 1.);
    float openR = uR * (${CINNAMON.spout.toFixed(3)} + ${(1 - CINNAMON.spout).toFixed(3)} * fallK);
    vec3 grainW = vec3(position.x * openR, uY + ${CINNAMON.height.toFixed(3)} * position.y * (1. - fallK * fallK), -position.z * openR);
    vA = step(.0001, fallK) * smoothstep(0., .12, fallK) * (1. - smoothstep(.9, 1., fallK)); vS = fract(aGrain.y * 97.); vC = aCorner;
    vec4 viewP = modelViewMatrix * vec4(grainW, 1.);
    viewP.xy += aCorner * .5 * max(aGrain.y, -viewP.z / uScale); // nunca menos de un pixel
    gl_Position = projectionMatrix * viewP;
  }`;
const GRAIN_FRAG = /* glsl */ `
  varying float vA; varying float vS; varying vec2 vC;
  void main() {
    float ptD = length(vC) * .5;
    if (ptD > .5 || vA < .01) discard;
    gl_FragColor = vec4(mix(vec3(.55, .29, .17), vec3(.42, .2, .1), vS), vA * (1. - smoothstep(.25, .5, ptD)));
    #include <colorspace_fragment>
  }`;

/** Tubo abierto que se adelgaza hacia abajo (radio rb en y = 0, rt en y = h). Más barato que importar CylinderGeometry. */
function tube(rt: number, rb: number, h: number, seg: number, rows: number): BufferGeometry {
  const pos: number[] = [], nor: number[] = [], idx: number[] = [];
  for (let j = 0; j <= rows; j++) {
    const v = j / rows, r = rb + (rt - rb) * v;
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      pos.push(r * c, v * h, r * s);
      nor.push(c, 0, s);
      if (i < seg && j < rows) { const k = j * (seg + 1) + i, n = k + seg + 1; idx.push(k, n, k + 1, k + 1, n, n + 1); }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
  g.setIndex(idx);
  return g;
}

/**
 * Sombra de contacto: plano con un degradado radial en una DataTexture de 64 px (sin canvas 2D: en Chrome el canvas
 * 2D va acelerado y su copia a WebGL se paga en la GPU justo cuando la página ya cargó).
 */
let shadowTex: DataTexture | null = null;
function contactShadow(w: number, d: number, opacity: number): Mesh {
  if (!shadowTex) {
    const n = 64, px = new Uint8Array(n * n * 4);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const r = Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2) / (n / 2);
      const a = r < 0.35 ? 1 - (0.45 * r) / 0.35 : Math.max(0, 0.55 * (1 - (r - 0.35) / 0.65)); // = el de studio-look
      px.set([0, 0, 0, Math.round(a * 255)], (y * n + x) * 4);
    }
    shadowTex = new DataTexture(px, n, n);
    shadowTex.needsUpdate = true;
  }
  const mesh = new Mesh(new PlaneGeometry(w, d), new MeshBasicMaterial({ map: shadowTex, transparent: true, opacity, depthWrite: false }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = -1;
  return mesh;
}

async function texture(url: string, color: boolean): Promise<Texture> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`cafecito: ${url} ${res.status}`);
  // igual que ImageBitmapLoader de three: sin premultiplicar ni convertir color, así la subida a WebGL es directa
  const bmp = await createImageBitmap(await res.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none', imageOrientation: 'none' });
  const t = new Texture(bmp);
  t.flipY = false; // UV de glTF: la imagen va tal cual
  if (color) t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

export async function createCafecitoScene(o: CafecitoOptions): Promise<CafecitoScene> {
  const [buf, cupTex, plateTex, croTex, croNormal] = await Promise.all([
    fetch(`${ASSETS}cafecito.glb`).then((r) => { if (!r.ok) throw new Error('cafecito: glb'); return r.arrayBuffer(); }),
    texture(`${ASSETS}cup.webp`, true),
    texture(`${ASSETS}plate.webp`, true),
    texture(`${ASSETS}croissant.webp`, true),
    texture(`${ASSETS}croissant-n.webp`, false),
  ]);
  await o.pause();
  // GLB solo cuantizado (sin meshopt): pesa un poco más pero el chunk se ahorra el decodificador
  const model = await readGlb(buf, { ready: Promise.resolve(), decodeGltfBuffer() { throw new Error('cafecito: meshopt'); } });

  await o.pause();
  const renderer = new WebGLRenderer({ canvas: o.canvas, context: o.context, alpha: true, antialias: !o.small });
  // Un shader que no compila deja la taza vacía (y no todos los drivers fallan igual: SwiftShader perdona cosas que
  // ANGLE/D3D no). Se anota y la escena no arranca: la página lo reporta con «Shader Error» y se queda el póster.
  let shaderError = '';
  renderer.debug.onShaderError = (gl, program, vs, fs) => {
    shaderError = [gl.getProgramInfoLog(program), gl.getShaderInfoLog(vs), gl.getShaderInfoLog(fs)].join('\n').trim() || '?';
  };
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = AgXToneMapping;
  renderer.toneMappingExposure = 1.15;
  const scene = new Scene();
  const cam = new PerspectiveCamera(FOV, ASPECT, 0.1, 40);

  const hemi = new HemisphereLight('#fff1e0', '#3a2015', 1.5);
  scene.add(hemi);
  const key = new DirectionalLight('#fff0dc', 2.6);
  key.position.set(-3, 5, 4);
  scene.add(key);
  const rim = new DirectionalLight('#ffd9a8', 0.9); // contraluz cálida: separa las piezas del fondo oscuro
  rim.position.set(3, 2, -4);
  scene.add(rim);

  // ---- piezas del GLB
  const geo = (name: string) => {
    const m = model.meshes.find((x) => x.name === name);
    if (!m) throw new Error(`cafecito: falta ${name}`);
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(m.position, 3));
    g.setAttribute('normal', new BufferAttribute(m.normal.array, 3, m.normal.normalized));
    g.setAttribute('uv', new BufferAttribute(m.uv.array, 2, m.uv.normalized));
    g.setIndex(new BufferAttribute(m.index, 1));
    return g;
  };
  // cerámica: esmalte brillante con una irregularidad leve (microrrelieve sin UV, como la de un esmalte a mano)
  const cupMat = new MeshStandardMaterial({ map: cupTex, roughness: 0.2, metalness: 0 });
  addMicroRelief(cupMat, { scale: [34, 34, 34], strength: 0.0016 });
  const plateMat = new MeshStandardMaterial({ map: plateTex, roughness: 0.2, metalness: 0 });
  // sin microrrelieve: el platón llena medio cuadro y las motas horneadas ya dan el esmalte a mano
  // corteza: mate en general, con el brillito de mantequilla que dan la luz principal y el entorno
  const croMat = new MeshStandardMaterial({ map: croTex, normalMap: croNormal, normalScale: new Vector2(1, -1), roughness: 0.48, metalness: 0 });

  const cupGroup = new Group(); // la taza gira despacio con el scroll; el café no (el líquido se queda quieto)
  cupGroup.add(new Mesh(geo('cup'), cupMat));
  scene.add(cupGroup);
  scene.add(new Mesh(geo('plate'), plateMat)); // ya viene estirado y en su lugar

  // cuernito quieto en el platón (la malla viene en su origen) y migajas (ya en su lugar, con la misma textura)
  const P = CROISSANT_POSE;
  const cro = new Mesh(geo('croissant'), croMat);
  cro.position.set(P.x, PLATE.floor, P.z);
  cro.rotation.y = P.yaw;
  cro.scale.setScalar(P.scale);
  scene.add(cro, new Mesh(geo('crumbs'), croMat));
  // centro de la media luna (≈ 0.2 hacia la panza, en unidades del modelo)
  const croC = new Vector3(P.x + 0.2 * P.scale * Math.sin(P.yaw), 0, P.z + 0.2 * P.scale * Math.cos(P.yaw));

  const tableShadow = contactShadow(PLATE.rim * PLATE.sx * 2.25, PLATE.rim * 2.25, 0.62);
  tableShadow.position.set(PLATE.cx, 0.002, PLATE.cz + 0.05);
  const cupShadow = contactShadow(1.0, 1.0, 0.42);
  cupShadow.position.y = PLATE.floor + 0.002;
  const croShadow = contactShadow(1.25, 1.25, 0.4);
  croShadow.position.set(croC.x, PLATE.floor + 0.002, croC.z + 0.04);
  scene.add(tableShadow, cupShadow, croShadow);

  // ---- café
  const u = {
    uT: { value: 0 }, uFoam: { value: 0 }, uHeart: { value: 0 }, uFlow: { value: 0 }, uStream: { value: 0 }, uDust: { value: 0 },
    uPour: { value: new Vector2() }, uLight: { value: new Vector3(-3, 5, 4) },
  };
  const coffeeMat = new ShaderMaterial({ uniforms: u, vertexShader: COFFEE_VERT, fragmentShader: COFFEE_FRAG });
  // plano recortado en el shader; un poco más ancho que el hueco: la orilla queda dentro de la pared (sin dientes)
  const coffee = new Mesh(new PlaneGeometry(2, 2), coffeeMat);
  coffee.rotation.x = -Math.PI / 2;
  scene.add(coffee);

  // ---- chorro de leche: más grueso arriba, con vaivén (más fuerte arriba, quieto donde toca el café)
  const wob = { uW: { value: 0 } };
  const streamMat = new MeshStandardMaterial({ color: '#fbf3e6', roughness: 0.32, metalness: 0 });
  streamMat.onBeforeCompile = (sh) => {
    sh.uniforms.uT = u.uT;
    sh.uniforms.uW = wob.uW;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uT, uW;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float wobK = position.y * .45 * uW;
        transformed.x += sin(position.y * 6. - uT * 10.) * .014 * wobK;
        transformed.z += cos(position.y * 4.6 - uT * 8.) * .01 * wobK;`);
  };
  streamMat.customProgramCacheKey = () => 'cr-stream';
  const streamGeo = tube(0.036, 0.02, 3, 12, 30);
  const stream = new Mesh(streamGeo, streamMat);
  stream.visible = false;
  scene.add(stream);

  // ---- vapor: de la taza y, más tenue, del cuernito recién horneado
  const wisp = (x: number, y: number, z: number, i: number, size: number, amt: number) => {
    const m = new Mesh(new PlaneGeometry(0.3 * size, 0.8 * size), new ShaderMaterial({
      uniforms: { uT: u.uT, uSeed: { value: i * 2.3 + 0.7 }, uAmt: { value: amt } },
      vertexShader: STEAM_VERT, fragmentShader: STEAM_FRAG, transparent: true, depthWrite: false,
    }));
    m.position.set(x, y, z);
    m.renderOrder = 2;
    scene.add(m);
    return m;
  };
  const steams = [-0.16, 0.04, 0.22].map((x, i) => wisp(x, 1.05 + i * 0.05, -0.05 + i * 0.06, i, 1, 0.6));
  const croSteams = [-0.12, 0.1].map((dx, i) => wisp(croC.x + dx, 0.62 + i * 0.06, croC.z - 0.05 * i, i + 3, 0.7, 0.45));

  // ---- canela: posiciones fijas con semilla (siempre las mismas); el avance las mueve en el shader
  const N = CINNAMON.count;
  const gpos = new Float32Array(N * 12), gdat = new Float32Array(N * 8), gcor = new Float32Array(N * 8), gidx: number[] = [];
  let seed = 0x2a1810;
  const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (let i = 0; i < N; i++) {
    const a = rnd() * Math.PI * 2, r = CINNAMON.land * Math.sqrt(rnd()) * (0.55 + 0.45 * rnd()); // más al centro, sobre el corazón
    const at = [Math.cos(a) * r, 0.75 + 0.5 * rnd(), Math.sin(a) * r], dat = [grainStart(rnd()), 0.008 + 0.014 * rnd() ** 2];
    for (let c = 0; c < 4; c++) { gpos.set(at, i * 12 + c * 3); gdat.set(dat, i * 8 + c * 2); }
    gcor.set([-1, -1, 1, -1, 1, 1, -1, 1], i * 8);
    const v = i * 4;
    gidx.push(v, v + 1, v + 2, v, v + 2, v + 3);
  }
  const grainGeo = new BufferGeometry();
  grainGeo.setAttribute('position', new BufferAttribute(gpos, 3));
  grainGeo.setAttribute('aGrain', new BufferAttribute(gdat, 2));
  grainGeo.setAttribute('aCorner', new BufferAttribute(gcor, 2));
  grainGeo.setIndex(gidx);
  const gu = { uP: { value: 0 }, uY: { value: 0.6 }, uR: { value: 0.5 }, uScale: { value: 500 } };
  const grains = new Mesh(grainGeo, new ShaderMaterial({ uniforms: gu, vertexShader: GRAIN_VERT, fragmentShader: GRAIN_FRAG, transparent: true, depthWrite: false }));
  grains.frustumCulled = false; // las posiciones las decide el shader
  grains.renderOrder = 3;
  scene.add(grains);

  // ---- estado
  let shown = -1, last = -1, lastT = 0, lastMove = -1e9, drawn = -1, dirty = true;
  const tmp = new Vector3();
  let camP = -1, camA = 0, camK: ReturnType<typeof cameraAt> | null = null;
  let width = 0, height = 0;

  const pose = (p: number) => {
    const s = pourAt(p);
    const y = liquidY(s.level);
    coffee.position.y = y;
    coffee.scale.setScalar(innerRadiusAt(y) + 0.012);
    u.uFoam.value = s.foam; u.uHeart.value = s.heart; u.uFlow.value = s.flow; u.uStream.value = s.stream; u.uDust.value = s.dust;
    gu.uP.value = p; gu.uY.value = y + 0.004; gu.uR.value = innerRadiusAt(y);
    grains.visible = p > CINNAMON.from && p < CINNAMON.to;
    u.uPour.value.set(s.pour[0], s.pour[1]);
    stream.visible = s.stream > 0.02;
    const R = innerRadiusAt(y);
    stream.position.set(s.pour[0] * R, y, -s.pour[1] * R);
    stream.scale.set(s.stream, 1, s.stream);
    wob.uW.value = s.stream;
    cupGroup.rotation.y = s.turn;
    for (const m of steams) (m.material as ShaderMaterial).uniforms.uAmt!.value = 0.45 + 0.55 * s.level;
    // el encuadre depende del aspecto real del canvas; se recalcula solo si cambió el avance o el tamaño
    if (p !== camP || cam.aspect !== camA) { camP = p; camA = cam.aspect; camK = cameraAt(p, cam.aspect); }
    const k = camK!;
    cam.position.set(...k.pos);
    cam.lookAt(tmp.set(...k.target));
  };

  const draw = (target: number, now: number) => {
    const dt = Math.min(64, lastT ? now - lastT : 16);
    lastT = now;
    if (target !== last) { last = target; lastMove = now; }
    // suavizado del scroll: la rueda avanza a saltos y la cámara no debe brincar
    if (shown < 0) shown = target;
    else shown += (target - shown) * (1 - Math.exp(-dt / 110));
    if (Math.abs(target - shown) < 0.0008) shown = target;
    const s = pourAt(shown);
    const live = s.stream > 0.02 && now - lastMove < 1400; // el chorro sigue moviéndose un rato tras el scroll
    if (live || shown !== target) u.uT.value += dt / 1000;
    pose(shown);

    // mismo cuadro que el anterior (nada se movió): no se vuelve a dibujar; con GPU por software cada cuadro cuesta
    if (shown !== drawn || live || dirty) {
      for (const m of [...steams, ...croSteams]) m.quaternion.copy(cam.quaternion);
      renderer.render(scene, cam);
      drawn = shown; dirty = false;
    }
    return shown !== target || live;
  };

  const resize = (w: number, h: number, dpr: number) => {
    width = w; height = h;
    if (!width || !height) return;
    renderer.setPixelRatio(Math.min(dpr || 1, o.small ? 1.5 : 2));
    renderer.setSize(width, height, false);
    dirty = true;
    cam.aspect = width / height;
    cam.updateProjectionMatrix();
    // tamaño de los granos: píxeles de alto del buffer / (2 tan(fov / 2))
    gu.uScale.value = (height * renderer.getPixelRatio()) / (2 * Math.tan((cam.fov * Math.PI) / 360));
  };

  const dispose = () => {
    const geos = new Set<BufferGeometry>(), mats = new Set<Material>();
    scene.traverse((ob) => { if (ob instanceof Mesh) { geos.add(ob.geometry); for (const m of [ob.material].flat()) mats.add(m); } });
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => { const mm = m as MeshStandardMaterial | MeshBasicMaterial; mm.map?.dispose(); m.dispose(); });
    croNormal.dispose();
    shadowTex?.dispose();
    shadowTex = null;
    scene.environment?.dispose();
    scene.clear();
    renderer.dispose();
    renderer.forceContextLoss();
  };

  // texturas a la GPU de una en una, cada una en su momento ocioso; luego shaders sin bloquear (KHR_parallel_shader_compile)
  for (const t of [cupTex, plateTex, croTex, croNormal]) { await o.pause(); renderer.initTexture(t); }
  await o.pause();
  pose(1);
  // todo visible para compilar todos los programas de una vez (el chorro y la canela incluidos, que al final no se ven)
  stream.visible = grains.visible = true;
  if (o.syncCompile) renderer.compile(scene, cam);
  else await renderer.compileAsync(scene, cam).catch(() => {});
  // un cuadro de prueba (el canvas aún es invisible): three revisa cada programa al usarlo por primera vez
  await o.pause();
  renderer.render(scene, cam);
  pose(1);
  // name = 'ShaderError': la página (o el worker) lo distingue de otras fallas; message trae el registro del driver
  if (shaderError) { dispose(); throw Object.assign(new Error(shaderError), { name: 'ShaderError' }); }

  return {
    draw,
    resize,
    async studio() {
      if (scene.environment) return;
      scene.environment = studioEnvironment(renderer);
      dirty = true;
      scene.environmentIntensity = 0.8;
      hemi.intensity = 0.7;
      if (o.syncCompile) renderer.compile(scene, cam);
      else await renderer.compileAsync(scene, cam).catch(() => {});
    },
    dispose,
  };
}
