/**
 * Planetas con texturas reales (Solar System Scope, CC BY 4.0, basadas en datos de la NASA; ver
 * tools/planets/). Chunk perezoso: la escena arranca con el color plano de cada planeta y lo cambia
 * por la textura cuando llega. Solo en la escena animada.
 *
 * - KTX2 con el lector compartido; 2K solo con pantalla grande y sin Save-Data (src/lib/texres.ts),
 *   y solo en los planetas que lo tienen (los chicos en pantalla se quedan en 1K).
 * - Luz: el Sol en el origen, con su tinte, y la exposición por distancia de src/lib/exposure.ts.
 * - Tierra: día (RGB) + especular del océano (A); noche (RGB) + nubes (A) que giran aparte.
 * - Venus: su atmósfera (sin superficie). Gigantes: bandas reales. Saturno: anillo con alfa real
 *   y la sombra del planeta.
 * - Las equirectangulares tienen la fila 0 en el polo norte y se suben sin voltear: el shader usa 1 − v.
 */
import { DoubleSide, RingGeometry, ShaderMaterial, type Color, type Mesh, type Texture, type Vector3, type WebGLRenderer } from 'three';
import type { PlanetId } from '../lib/orbits';
import { planetExposure } from '../lib/exposure';
import { saveData, wants2k } from '../lib/texres';
import { useKtx2 } from './ktx2';

export const PLANETS_BASE = '/planets/v1/';
/** Planetas con versión de 2K (los demás se ven chicos incluso en escritorio). */
const HAS_2K = new Set(['earth-day', 'earth-night', 'mars', 'jupiter', 'saturn']);
/** Radios del anillo en radios de Saturno: la textura va del anillo C (1.236) al borde del A (2.27). */
export const RING_IN = 1.236;
export const RING_OUT = 2.27;
/** Ganancia de la luz del Sol (lineal) y ambiente: el lado de noche casi negro, como en el espacio. */
const SUN_GAIN = '2.6';
const AMBIENT = 'vec3(.012, .014, .02)';

export const planetFiles = (hi: boolean) => {
  const f = (k: string) => `${PLANETS_BASE}${k}-${hi && HAS_2K.has(k) ? 2 : 1}k.ktx2`;
  return {
    mercury: [f('mercury')], venus: [f('venus')], earth: [f('earth-day'), f('earth-night')], mars: [f('mars')],
    jupiter: [f('jupiter')], saturn: [f('saturn')], uranus: [f('uranus')], neptune: [f('neptune')],
    ring: `${PLANETS_BASE}saturn-ring.ktx2`,
  } satisfies Record<PlanetId, string[]> & { ring: string };
};

const VERT = /* glsl */ `
  varying vec2 vUv; varying vec3 vN, vP, vL;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.);
    vP = wp.xyz; vUv = uv; vL = position;
    vN = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }`;

const COMMON = /* glsl */ `
  uniform vec3 uSun, uTint; uniform float uExp;
  varying vec2 vUv; varying vec3 vN, vP, vL;
  vec3 tex(sampler2D t, vec2 uv) { return sRGBTransferEOTF(texture2D(t, vec2(uv.x, 1. - uv.y))).rgb; }
  vec3 sunLight(float d) { return uTint * max(d, 0.) * uExp * ${SUN_GAIN}; }`;

const GENERIC = /* glsl */ `${COMMON}
  uniform sampler2D uMap; uniform float uLimb;
  void main() {
    vec3 N = normalize(vN), L = normalize(uSun - vP), V = normalize(cameraPosition - vP);
    vec3 alb = tex(uMap, vUv);
    // oscurecimiento del limbo (atmósferas gruesas: gigantes y Venus); 0 en los rocosos
    float limb = mix(1., pow(max(dot(N, V), 0.), .35), uLimb);
    gl_FragColor = vec4(alb * (sunLight(dot(N, L)) * limb + ${AMBIENT}), 1.);
    #include <colorspace_fragment>
  }`;

const EARTH = /* glsl */ `${COMMON}
  uniform sampler2D uDay, uNight; uniform float uClouds;
  void main() {
    vec3 N = normalize(vN), L = normalize(uSun - vP), V = normalize(cameraPosition - vP);
    vec2 uv = vec2(vUv.x, 1. - vUv.y);
    vec4 day = texture2D(uDay, uv), night = texture2D(uNight, uv);
    float cloud = texture2D(uNight, vec2(fract(uv.x + uClouds), uv.y)).a;
    float d = dot(N, L);
    float dayW = smoothstep(-.12, .18, d);
    vec3 ground = sRGBTransferEOTF(vec4(day.rgb, 1.)).rgb * (1. - .35 * cloud); // sombra suave de las nubes
    vec3 surf = mix(ground, vec3(.9), cloud);
    vec3 c = surf * sunLight(d);
    // brillo del Sol en el océano (máscara especular en el alfa del día), sin nubes encima
    vec3 H = normalize(L + V);
    c += uTint * pow(max(dot(N, H), 0.), 60.) * day.a * (1. - cloud) * max(d, 0.) * uExp * .9;
    // luces de las ciudades solo en el lado de noche (se resta el azul de fondo del mapa)
    vec3 lights = max(sRGBTransferEOTF(vec4(night.rgb, 1.)).rgb - vec3(.004, .004, .012), 0.);
    c += lights * (1. - dayW) * (1. - .8 * cloud) * 1.6;
    // atmósfera: borde azul del lado iluminado
    c += vec3(.25, .45, 1.) * pow(1. - max(dot(N, V), 0.), 3.) * dayW * .35 * uExp;
    gl_FragColor = vec4(c + ${AMBIENT} * surf, 1.);
    #include <colorspace_fragment>
  }`;

const RING = /* glsl */ `${COMMON}
  uniform sampler2D uMap; uniform vec3 uCenter; uniform float uR;
  void main() {
    float u = (length(vL.xy) - ${RING_IN}) / (${RING_OUT} - ${RING_IN});
    if (u < 0. || u > 1.) discard;
    vec4 t = texture2D(uMap, vec2(u, .5));
    vec3 L = normalize(uSun - vP);
    // sombra del planeta: el rayo hacia el Sol cruza la esfera
    vec3 oc = vP - uCenter; float b = dot(oc, L); float h = b * b - (dot(oc, oc) - uR * uR);
    float lit = (h > 0. && b < 0.) ? .06 : 1.;
    // las partículas del anillo dispersan la luz hacia los dos lados: no depende de la cara
    vec3 c = sRGBTransferEOTF(vec4(t.rgb, 1.)).rgb * uTint * uExp * ${SUN_GAIN} * .55 * lit;
    gl_FragColor = vec4(c, t.a);
    #include <colorspace_fragment>
  }`;

export interface PlanetTarget { id: PlanetId; a: number; spin: Mesh; ring: Mesh | null; radius: () => number }

export interface PlanetKit {
  /** Avanza el giro propio de las nubes de la Tierra (segundos de la escena). */
  update(seconds: number): void;
  dispose(): void;
}

export async function loadPlanets(renderer: WebGLRenderer, o: { small: boolean; sun: { value: Vector3 }; tint: Color; targets: PlanetTarget[] }): Promise<PlanetKit> {
  const hi = wants2k(o.small, renderer.domElement.clientWidth, devicePixelRatio, saveData());
  const files = planetFiles(hi);
  const reader = useKtx2(renderer);
  const cache = new Map<string, Promise<Texture>>();
  const load = (url: string) => {
    let p = cache.get(url);
    if (!p) cache.set(url, (p = reader.load2D(url)));
    return p;
  };
  const mats: ShaderMaterial[] = [];
  const texs: Texture[] = [];
  const clouds = { value: 0 };
  const exp = (a: number) => ({ value: planetExposure(a) });
  try {
    await Promise.all(
      o.targets.map(async (t) => {
        const ts = await Promise.all(files[t.id].map(load));
        texs.push(...ts);
        const base = { uSun: o.sun, uTint: { value: o.tint }, uExp: exp(t.a) };
        const mat =
          t.id === 'earth'
            ? new ShaderMaterial({ uniforms: { ...base, uDay: { value: ts[0] }, uNight: { value: ts[1] }, uClouds: clouds }, vertexShader: VERT, fragmentShader: EARTH })
            : new ShaderMaterial({
                uniforms: { ...base, uMap: { value: ts[0] }, uLimb: { value: ['venus', 'jupiter', 'saturn', 'uranus', 'neptune'].includes(t.id) ? 1 : 0 } },
                vertexShader: VERT,
                fragmentShader: GENERIC,
              });
        mats.push(mat);
        t.spin.material = mat;
        for (const c of t.spin.children) c.visible = false; // sin el contorno de tinta del estilo toon
        if (t.ring) {
          const rt = await load(files.ring);
          texs.push(rt);
          const center = { value: t.spin.getWorldPosition(t.spin.position.clone()) };
          const rmat = new ShaderMaterial({
            uniforms: { ...base, uMap: { value: rt }, uCenter: center, uR: { value: t.radius() } },
            vertexShader: VERT,
            fragmentShader: RING,
            transparent: true,
            depthWrite: false,
            side: DoubleSide,
          });
          rmat.onBeforeRender = () => {
            t.spin.getWorldPosition(center.value);
            rmat.uniforms.uR!.value = t.radius();
          };
          mats.push(rmat);
          t.ring.geometry.dispose();
          t.ring.geometry = new RingGeometry(RING_IN, RING_OUT, 128, 1);
          t.ring.material = rmat;
        }
      }),
    );
  } finally {
    reader.release();
  }
  return {
    update(seconds) {
      // las nubes dan una vuelta cada ~40 s de escena más que la superficie: se nota que van aparte
      clouds.value = (seconds / 40) % 1;
    },
    dispose() {
      mats.forEach((m) => m.dispose());
      new Set(texs).forEach((t) => t.dispose());
    },
  };
}
