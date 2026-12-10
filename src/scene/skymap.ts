/**
 * Fondo del hero: el cielo real (NASA/Goddard SVS, Deep Star Maps 2020) en el marco
 * eclíptico, girado con la cámara (camLon) igual que los planetas. Chunk perezoso:
 * lo importa hero.ts después del primer cuadro.
 *
 *   - Escena animada: cubemap KTX2 (1K en pantallas chicas, 2K en las demás) con el
 *     lector compartido de ktx2.ts. Entra con un fundido de 600 ms sobre el fondo oscuro.
 *   - Vista fija (reduced-motion): equirectangular WebP del mismo cielo, sin
 *     transcodificador ni KTX2, sin fundido.
 *
 * Las texturas vienen de scripts/sky/bake.py (sin ganancia); la exposición va aquí
 * (SKY_GAIN): tenue, sin bloom, para no competir con los planetas ni con el texto.
 * Plan: docs/plans/2026-12-10-cielo-real.md.
 */
import {
  BufferGeometry,
  Float32BufferAttribute,
  LinearFilter,
  Matrix3,
  Mesh,
  NoBlending,
  RepeatWrapping,
  Scene,
  ShaderMaterial,
  Texture,
  type Color,
  type PerspectiveCamera,
  type WebGLRenderer,
} from 'three';
import { eclipticToScene, transpose } from '../lib/celestial';

/** Carpeta con versión: los archivos se sirven con caché inmutable (public/_headers). */
export const SKY_BASE = '/sky/v1/';
/** Exposición del cielo (lineal). Ajustada para contraste AA del texto encima. */
export const SKY_GAIN = 0.45;
const FADE_MS = 600;

export interface SkyOpts {
  renderer: WebGLRenderer;
  /** Pantalla chica (< 640 px): cubemap de 1K. */
  small: boolean;
  /** Vista fija (reduced-motion): equirectangular estático, sin KTX2. */
  still: boolean;
  /** --color-bg en lineal. */
  bg: Color;
  /** Se llama al terminar de cargar (la vista fija vuelve a pintar). */
  onLoad?: () => void;
}

export interface SkyMap {
  /** Dibuja el fondo con la cámara de la escena solar; no hace nada hasta que carga. */
  render(cam: PerspectiveCamera, camLon: number): void;
  dispose(): void;
}

/**
 * Archivos según el modo y la pantalla. El cubo de 2K va en 6 KTX2 (una cara cada uno):
 * el encoder WASM no pasa de 12.6 Mpix por archivo.
 */
export const skyFiles = (still: boolean, small: boolean, hi = !small): string[] =>
  still ? [`still-eq-${small ? 2048 : 4096}.webp`] : hi ? [0, 1, 2, 3, 4, 5].map((i) => `sky-2k-${i}.ktx2`) : ['sky-1k.ktx2'];

/**
 * Ancho mínimo del canvas en píxeles físicos (ancho CSS × DPR, con el DPR topado en 2 como el
 * renderer) para pedir las caras de 2K. Con el FOV vertical de 38° y pantalla 16:10, el cielo
 * abarca ~58° de ancho: a 1280 px físicos son ~22 px por grado, y una cara de 1K da 11.4 (se
 * ampliaría ×2); la de 2K da 22.8 (~1:1). Por debajo, el 1K basta. Decisión de Jalil (2026-12-10).
 */
export const SKY_2K_MIN_PX = 1280;

/** 2K solo en pantallas grandes que lo aprovechan y sin Save-Data; si no, el cubo de 1K (1.1 MB). */
export const wants2k = (small: boolean, cssWidth: number, dpr: number, saveData: boolean): boolean =>
  !small && !saveData && cssWidth * Math.min(dpr, 2) >= SKY_2K_MIN_PX;

const saveData = () => (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;

const VERT = /* glsl */ `
  uniform mat4 uInvProj; uniform mat3 uCamRot, uToSky;
  varying vec3 vDir;
  void main() {
    gl_Position = vec4(position.xy, 1., 1.);
    vec4 v = uInvProj * vec4(position.xy, 1., 1.);
    vDir = uToSky * (uCamRot * (v.xyz / v.w));
  }`;

const FRAG = /* glsl */ `
  #ifdef EQ
  uniform sampler2D uMap;
  #else
  uniform samplerCube uMap;
  #endif
  uniform vec3 uBg; uniform float uGain, uFade;
  varying vec3 vDir;
  void main() {
    vec3 d = normalize(vDir);
    #ifdef EQ
    vec2 uv = vec2(fract(atan(d.y, d.x) / 6.28318531), .5 - asin(clamp(d.z, -1., 1.)) / 3.14159265);
    vec4 c = texture2D(uMap, uv);
    #else
    vec4 c = textureCube(uMap, d);
    #endif
    // Las texturas vienen en sRGB y se suben sin conversión (NoColorSpace): se decodifican aquí.
    c = sRGBTransferEOTF(c);
    gl_FragColor = vec4(uBg + uGain * c.rgb, 1.);
    #include <colorspace_fragment>
    // Dither de ±½ LSB: sin bandas en el negro.
    gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;
    gl_FragColor = vec4(gl_FragColor.rgb * uFade, uFade);
  }`;

async function loadStill(small: boolean): Promise<Texture> {
  const res = await fetch(SKY_BASE + skyFiles(true, small)[0]);
  if (!res.ok) throw new Error(`sky: ${res.status}`);
  const t = new Texture(await createImageBitmap(await res.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }));
  t.flipY = false;
  t.wrapS = RepeatWrapping;
  t.minFilter = LinearFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

export function createSkyMap(o: SkyOpts): SkyMap {
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const mat = new ShaderMaterial({
    defines: o.still ? { EQ: '' } : {},
    uniforms: {
      uMap: { value: null },
      uInvProj: { value: null },
      uCamRot: { value: new Matrix3() },
      uToSky: { value: new Matrix3() },
      uBg: { value: o.bg },
      uGain: { value: SKY_GAIN },
      uFade: { value: 0 },
    },
    vertexShader: VERT,
    fragmentShader: FRAG,
    blending: NoBlending,
    depthTest: false,
    depthWrite: false,
  });
  const mesh = new Mesh(geo, mat);
  mesh.frustumCulled = false;
  const scene = new Scene();
  scene.add(mesh);
  const u = mat.uniforms;

  let tex: Texture | null = null;
  let t0 = 0;
  let dead = false;
  let release: (() => void) | null = null;

  const load = o.still
    ? loadStill(o.small)
    : import('./ktx2').then(({ useKtx2 }) => {
        const reader = useKtx2(o.renderer);
        release = reader.release;
        const hi = wants2k(o.small, o.renderer.domElement.clientWidth, devicePixelRatio, saveData());
        return reader.loadCube(skyFiles(false, o.small, hi).map((f) => SKY_BASE + f));
      });
  load
    .then((t) => {
      if (dead) return t.dispose();
      tex = t;
      u.uMap!.value = t;
      t0 = performance.now();
      o.onLoad?.();
    })
    .catch(() => {
      // Sin cielo: se queda el fondo oscuro de siempre.
    });

  return {
    render(cam, camLon) {
      if (!tex) return;
      cam.updateMatrixWorld();
      u.uInvProj!.value = cam.projectionMatrixInverse;
      (u.uCamRot!.value as Matrix3).setFromMatrix4(cam.matrixWorld);
      (u.uToSky!.value as Matrix3).set(...transpose(eclipticToScene(camLon)));
      u.uFade!.value = o.still ? 1 : Math.min(1, (performance.now() - t0) / FADE_MS);
      o.renderer.render(scene, cam);
    },
    dispose() {
      dead = true;
      tex?.dispose();
      geo.dispose();
      mat.dispose();
      release?.();
    },
  };
}
