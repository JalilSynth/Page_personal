/**
 * Osito polar del hero de «Academia Polar» (sitio de muestra): pivotes, cámara y animación (parpadeo,
 * respiración y mirada). Puro (sin DOM ni three.js): lo usa src/scene/polar-oso-scene.ts y lo vigila vitest.
 * El modelo lo hace tools/blender/academia-polar-oso.py; sus pivotes y su cámara son los mismos de aquí (si cambias
 * uno, cambia el otro). Coordenadas de three.js: y arriba, frente +z. 1 unidad ≈ 25 cm.
 */
import { SALUDO, type V3 } from './academia-polar-rig';

export type { V3 };

/** Rutas de los archivos del modelo (carpeta versionada: caché inmutable). */
export const OSO_URL = '/models/academia-polar/v1/oso.glb';
/** Póster (cuadro en reposo de la misma escena toon, tools/academia-polar-oso/capturar.mjs): 600 × 720 y 400 × 480. */
export const POSTER = { w: 600, h: 720, base: '/samples/academia-polar/v2/oso' } as const;

/** Pivotes: cuello (cabeza con rasgos y birrete), hombro del brazo que saluda y centro de cada ojo. */
export const PIV_CABEZA: V3 = [0, 1.22, 0.02];
export const PIV_BRAZO: V3 = [0.5, 1.06, 0.08];
export const OJO_I: V3 = [-0.215, 1.78, 0.54];
export const OJO_D: V3 = [0.215, 1.78, 0.54];
/** Cámara del póster y de la escena (proporción 5:6). */
export const CAMARA = { pos: [0, 1.38, 6.4] as V3, target: [0, 1.22, 0] as V3, fov: 28 };

/** Qué grupo mueve a cada malla del GLB. */
export const GRUPO: Record<string, 'cabeza' | 'brazo' | 'ojo_i' | 'ojo_d' | 'cuerpo'> = {
  cuerpo: 'cuerpo', bufanda: 'cuerpo', brazo: 'brazo', cabeza: 'cabeza', rasgos: 'cabeza', birrete: 'cabeza', ojo_i: 'ojo_i', ojo_d: 'ojo_d',
};
/** Material de cada malla (toon): pelo, brillo (ojos y nariz, borde de luz más fino) o tela (bufanda y birrete). */
export const MATERIAL: Record<string, 'pelo' | 'brillo' | 'tela'> = {
  cuerpo: 'pelo', cabeza: 'pelo', brazo: 'pelo', ojo_i: 'brillo', ojo_d: 'brillo', rasgos: 'brillo', bufanda: 'tela', birrete: 'tela',
};

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const suave = (t: number) => { const k = clamp(t, 0, 1); return k * k * (3 - 2 * k); };

/* ---------- Saludo ---------- */

/** Duración del saludo (s). La animación (con todo el cuerpo y el brazo articulado) vive en academia-polar-rig.ts. */
export const SALUDO_S = SALUDO.total;

/* ---------- Parpadeo y respiración ---------- */

/** Intervalos entre parpadeos (s): irregulares para que no se sienta mecánico; uno de ellos es doble. */
export const PARPADEOS = [3.4, 4.6, 0.32, 3.1, 5.2] as const;
const CICLO = PARPADEOS.reduce((s, x) => s + x, 0);
const CIERRE = 0.07, APERTURA = 0.1;

/** Apertura de los ojos (1 abiertos, 0.08 cerrados) a los t segundos: cada parpadeo cierra en 70 ms y abre en 100 ms. */
export function aperturaOjos(t: number): number {
  if (!(t >= 0)) return 1;
  const L = CIERRE + APERTURA;
  let u = t % CICLO;
  for (const d of PARPADEOS) {
    if (u < d) {
      const tau = L - (d - u); // tiempo desde que empezó el parpadeo (al final de cada intervalo)
      if (tau < 0) return 1;
      return tau < CIERRE ? 1 - 0.92 * suave(tau / CIERRE) : 0.08 + 0.92 * suave((tau - CIERRE) / APERTURA);
    }
    u -= d;
  }
  return 1;
}

/** Respiración: escala vertical del cuerpo (±1.4 %, ciclo de 3.4 s). */
export const respiracion = (t: number) => 1 + 0.014 * Math.sin((2 * Math.PI * t) / 3.4);

/* ---------- Mirada ---------- */

export interface Mirada { x: number; y: number; z: number }

/**
 * Hacia dónde ve la cabeza: px, py ∈ [−1, 1] es el puntero respecto al centro del oso (derecha y arriba positivos) y
 * baja ∈ [0, 1] cuánto se ha bajado por la página (al bajar mira hacia la ruta, abajo). Ángulos en radianes:
 * x = cabeceo (positivo = mirar abajo), y = giro, z = ladeo.
 */
export function mirada(px: number, py: number, baja: number): Mirada {
  const x = clamp(px, -1, 1), y = clamp(py, -1, 1), b = clamp(baja, 0, 1);
  return { x: clamp(-y * 0.2 + b * 0.38, -0.25, 0.45), y: x * 0.38 * (1 - 0.5 * b), z: -x * 0.07 };
}

/** Acerca `actual` a `meta` con suavizado exponencial (independiente de los cuadros por segundo). */
export function acercar(actual: number, meta: number, dt: number, rapidez = 6): number {
  return actual + (meta - actual) * (1 - Math.exp(-Math.max(0, dt) * rapidez));
}
