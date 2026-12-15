/**
 * Encuadre y semillas del hero, sin three.js (2026-12-12, póster calculado).
 *
 * Lo usa la escena (src/scene/hero.ts); hasta el 2026-12-15 también el póster 2D (hero-poster.ts, retirado):
 * misma cámara, misma regla de encuadre de Júpiter, mismos números aleatorios en el mismo
 * orden. Así el póster dibuja el primer cuadro de la escena sin bajar three.js.
 *
 * La cámara se reproduce con la misma aritmética que PerspectiveCamera.lookAt +
 * updateProjectionMatrix (con setViewOffset) + Vector3.project de three r187; la prueba
 * hero-view.test.ts lo compara contra three.
 */
import { BELT_W0, CAM_AU, PLANETS, dayAt, dist, frameElongation, longitude, size, type Rect } from './orbits';

export type V3 = [number, number, number];

/** Alto del marco ortográfico (unidades de escena). */
export const H = 10;
export const CAM_H = 2.6;
export const FOV = 38;
export const NEAR = 0.3;
export const FAR = 200;
/** Halo del Sol: alcance máximo en radios solares (rayos ≤ 1.26, corte k ≥ 0.5 ⇒ r ≤ 1.6). */
export const HALO_REACH = 1.6;
/** En pantallas < 640 px el halo se encoge: alcance 1 + 0.6 / 1.5 = 1.4 radios. */
export const HALO_SCALE_SMALL = 1.5;
/** Margen mínimo (px) entre el borde del halo y la placa del texto. */
export const HALO_GAP = 16;
/** Alcance máximo de una CME (radios): el plano de la corona mide 2.1 de radio; en móvil, menos. */
export const CME_REACH = 2.0;
export const CME_REACH_SMALL = 1.8;
export const NEAR0 = 4.4;
export const NEAR1 = 6;
/** Semilla de los números aleatorios de la escena (manchas, cinturón, carriles, cráteres). */
export const SCENE_SEED = 20261126;
/** Semilla de las tormentas del Sol (src/lib/storms.ts). */
export const STORM_SEED = 20261211;
/** Semilla de las rocas con física (createBodies). */
export const BODY_SEED = 4242;
/** Radio de la órbita de la cámara (unidades comprimidas). */
export const RC = dist(CAM_AU);
/** Unidades de pantalla por unidad de escena a distancia 1 (plano de interacción). */
export const K_FG = H / (2 * Math.tan((FOV / 2) * (Math.PI / 180)));
const PITCH = Math.atan2(CAM_H + 1.2, RC);

/** Pantalla chica: menos rocas y menos cinturón, halo más corto (misma regla que hero.ts). */
export const isSmall = (canvasWidth: number) => canvasWidth < 640;
export const rockCount = (small: boolean) => (small ? 4 : 7);
export const beltCount = (small: boolean) => (small ? 120 : 220);
/** DPR del renderer (y del póster). */
export const sceneDpr = (dpr: number, small: boolean) => Math.min(dpr, small ? 1.5 : 2);

/** Igual que MathUtils.degToRad (x · DEG2RAD), para dar los mismos bits. */
const DEG2RAD = Math.PI / 180;
const deg = (d: number) => d * DEG2RAD;

/** Punto de mira del encuadre inicial: el Sol queda a la derecha, lejos del texto. */
export function cameraTarget(w: number, frame0: number): V3 {
  const half = Math.atan((Math.tan(deg(FOV / 2)) * w) / frame0);
  return [-RC * Math.tan(half * (w > frame0 ? 0.52 : 0.1)), -1.2, 0];
}

/** Cámara en perspectiva: posición, base (columnas de la matriz de mundo) y proyección. */
export interface Cam {
  pos: V3;
  /** Ejes de la cámara en el mundo (x derecha, y arriba, z hacia atrás). */
  x: V3; y: V3; z: V3;
  /** Elementos de la proyección que importan: x' = px·x/(−z), y' = py·y/(−z) − by. */
  px: number; py: number; by: number;
  /** Canvas (px CSS) y alto del marco. */
  cw: number; ch: number; fh: number;
  /** px por unidad a distancia 1 (en el marco). */
  focal: number;
}

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
const norm = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/**
 * Cámara de la escena para un canvas cw × ch cuyo FOV abarca la franja superior de fh px
 * (setViewOffset si fh < ch), en (0, CAM_H, RC) mirando a `target`.
 */
export function makeCam(cw: number, ch: number, fh: number, target: V3, pos: V3 = [0, CAM_H, RC]): Cam {
  // Matrix4.lookAt (cámara: z = ojo − mira) con up = +Y
  let z = sub(pos, target);
  if (len(z) === 0) z = [0, 0, 1];
  z = norm(z);
  let x = cross([0, 1, 0], z);
  if (len(x) === 0) { z = [z[0] + 1e-4, z[1], z[2]]; z = norm(z); x = cross([0, 1, 0], z); }
  x = norm(x);
  const y = cross(z, x);
  // updateProjectionMatrix con vista desplazada: el alto crece a ch/fh, el borde superior no se mueve
  const aspect = cw / fh;
  const top = NEAR * Math.tan(deg(FOV / 2));
  let height = 2 * top;
  const width = aspect * height;
  if (fh < ch) height *= ch / fh;
  const bottom = top - height;
  return {
    pos, x, y, z,
    px: (2 * NEAR) / width,
    py: (2 * NEAR) / (top - bottom),
    by: (top + bottom) / (top - bottom),
    cw, ch, fh,
    focal: fh / 2 / Math.tan(deg(FOV / 2)),
  };
}

/** Punto del mundo en coordenadas de cámara (z < 0 delante). */
export const toView = (c: Cam, p: V3): V3 => {
  const d = sub(p, c.pos);
  return [dot(d, c.x), dot(d, c.y), dot(d, c.z)];
};

/** Vector3.project: coordenadas normalizadas (−1…1); detrás de la cámara se invierten, como en three. */
export function ndc(c: Cam, p: V3): V3 {
  const [x, y, z] = toView(c, p);
  const w = -z;
  const a = (FAR + NEAR) / (FAR - NEAR), b = (2 * FAR * NEAR) / (FAR - NEAR);
  return [(c.px * x) / w, (c.py * y + c.by * z) / w, (-a * z - b) / w];
}

/** Proyección a px CSS del canvas (y hacia abajo), con la profundidad de vista (> 0 delante). */
export function toScreen(c: Cam, p: V3): { x: number; y: number; depth: number } {
  const v = ndc(c, p);
  return { x: ((v[0] + 1) / 2) * c.cw, y: ((1 - v[1]) / 2) * c.ch, depth: -toView(c, p)[2] };
}

/** Rayo (dirección unitaria en el mundo) que pasa por el px CSS (sx, sy) del canvas. */
export function rayAt(c: Cam, sx: number, sy: number): V3 {
  const nx = (sx / c.cw) * 2 - 1, ny = 1 - (sy / c.ch) * 2;
  const vx = nx / c.px, vy = (ny + c.by) / c.py; // en vista a z = −1
  return norm([c.x[0] * vx + c.y[0] * vy - c.z[0], c.x[1] * vx + c.y[1] * vy - c.z[1], c.x[2] * vx + c.y[2] * vy - c.z[2]]);
}

const angleTo = (a: V3, b: V3) => {
  const den = Math.sqrt(dot(a, a) * dot(b, b));
  if (den === 0) return Math.PI / 2;
  return Math.acos(Math.min(1, Math.max(-1, dot(a, b) / den)));
};

const JUP = PLANETS.find((p) => p.id === 'jupiter')!;

/**
 * Longitud de la cámara (grados) que encuadra a Júpiter a la izquierda del Sol con la regla de
 * frameElongation; misma sonda que frameJupiter de hero.ts. `plate` en px relativos al canvas.
 */
export function frameCamLon(c: Cam, plate: Rect | null, start: Date, seconds = 0): number {
  const RJ = dist(JUP.a);
  const rJ = size(JUP.R);
  const back: V3 = [-c.pos[0], -c.pos[1], -c.pos[2]];
  const probe = (e: number) => {
    const jp: V3 = [RJ * Math.sin(Math.PI + e), 0, RJ * Math.cos(Math.PI + e)];
    const toJ = sub(jp, c.pos);
    const eps = angleTo(back, toJ);
    const r = (rJ / len(toJ)) * c.focal;
    const v = ndc(c, jp);
    const y = ((1 - v[1]) / 2) * c.ch;
    return { eps, inside: Math.abs(v[0]) <= 1 && y >= 0 && y <= c.fh, x: ((v[0] + 1) / 2) * c.cw, y, r };
  };
  const e = frameElongation(probe, plate);
  return longitude(JUP, dayAt(start, seconds)) + ((Math.PI + e) * 180) / Math.PI;
}

/** Radio del Sol en px y alcance del halo/CME que no entra a la placa (fitHalo de hero.ts). */
export function haloFit(c: Cam, sunR: number, small: boolean, plate: Rect | null) {
  const base = small ? HALO_SCALE_SMALL : 1;
  const cmeCap = small ? CME_REACH_SMALL : CME_REACH;
  const v = ndc(c, [0, 0, 0]);
  const sx = ((v[0] + 1) / 2) * c.cw, sy = ((1 - v[1]) / 2) * c.ch;
  const px = c.focal * (sunR / len(c.pos));
  if (!plate) return { sx, sy, px, haloScale: base, cmeMax: cmeCap };
  const d = Math.hypot(Math.max(plate.x - sx, 0, sx - (plate.x + plate.w)), Math.max(plate.y - sy, 0, sy - (plate.y + plate.h)));
  const room = d - HALO_GAP - px;
  const need = (HALO_REACH - 1) * px;
  return { sx, sy, px, haloScale: room <= 0 ? 8 : Math.max(base, need / room), cmeMax: room <= 0 ? 1 : Math.min(cmeCap, 1 + room / px) };
}

export interface BeltSeed { r: number; th: number; y: number; size: number; w: number; ax: V3; spin: number; sq: V3 }
export interface CraterSeed { c: V3; R: number; d: number }
export interface SceneSeeds {
  /** Manchas del Sol (sin normalizar, como salen del generador). */
  spots: V3[];
  spotDrift: number[];
  belt: BeltSeed[];
  /** Carriles y tamaños de las rocas con física. */
  lanes: { y: number; vx: number }[];
  sizes: number[];
  craters: CraterSeed[][];
}

/**
 * Números aleatorios del armado de la escena, en el orden exacto en que hero.ts los pide
 * a `rand` (rng(SCENE_SEED)). Después de esto la escena sigue usando el mismo `rand`.
 * Los vectores salen sin normalizar: cada quien normaliza con su propia aritmética.
 */
export function sceneSeeds(rand: () => number, small: boolean): SceneSeeds {
  const rr = (a: number, b: number) => a + (b - a) * rand();
  const spots = Array.from({ length: 5 }, (): V3 => [rr(-1, 1), rr(-0.35, 0.35), rr(-1, 1)]);
  const spotDrift = spots.map(() => rr(-0.03, 0.03));
  const belt = Array.from({ length: beltCount(small) }, (): BeltSeed => {
    const r = dist(rr(2.15, 3.3));
    const th = rr(0, 2 * Math.PI);
    const y = rr(-0.22, 0.22) * (1 + rand());
    const sz = rr(0.022, 0.06);
    const w = BELT_W0 * (r / RC) ** -1.5; // tercera ley de Kepler
    const ax: V3 = [rr(-1, 1), rr(-1, 1), rr(-1, 1)];
    const spin = rr(0.3, 1.4);
    const sq: V3 = [rr(0.75, 1.25), rr(0.75, 1.25), rr(0.75, 1.25)];
    return { r, th, y, size: sz, w, ax, spin, sq };
  });
  const N = rockCount(small);
  const lanes: { y: number; vx: number }[] = [];
  const sizes: number[] = [];
  for (let i = 0; i < N; i++) {
    // Más abajo en pantalla = más cerca = más grande y más rápida.
    const t = (i + rr(0.1, 0.9)) / N;
    const depth = (1 - t) * 5.4 + t * 3.5; // MathUtils.lerp(5.4, 3.5, t)
    sizes.push((rr(0.035, 0.06) * K_FG) / depth);
    lanes.push({ y: -K_FG * Math.tan(Math.atan2(CAM_H, depth) - PITCH), vx: (-BELT_W0 * RC * K_FG) / depth });
  }
  const craters: CraterSeed[][] = [];
  for (let i = 0; i < N; i++) {
    craters.push(Array.from({ length: 3 + Math.floor(rand() * 4) }, (): CraterSeed => ({
      c: [rr(-1, 1), rr(-1, 1), rr(-1, 1)],
      R: rr(0.25, 0.52),
      d: rr(0.16, 0.28),
    })));
  }
  return { spots, spotDrift, belt, lanes, sizes, craters };
}

/** MathUtils.smoothstep de three. */
export const smoothstep = (x: number, min: number, max: number) => {
  if (x <= min) return 0;
  if (x >= max) return 1;
  const t = (x - min) / (max - min);
  return t * t * (3 - 2 * t);
};

/** Superficie de una roca: dirección unitaria → punto (esfera deformada con cráteres). */
export function rockSurface(seed: number, craters: { c: V3; R: number; d: number }[]) {
  return (n: V3): V3 => {
    let k = 1 + 0.2 * Math.sin(n[0] * 3.1 + seed) * Math.cos(n[1] * 2.7 - seed * 1.3) + 0.1 * Math.sin(n[2] * 5.3 + seed * 2.1);
    for (const cr of craters) {
      const x = Math.acos(Math.min(1, dot(n, cr.c))) / cr.R;
      if (x < 1.6) k += x < 1 ? -cr.d * (1 - x * x) + 0.25 * cr.d * x ** 6 : 0.25 * cr.d * Math.exp(-(((x - 1) / 0.22) ** 2));
    }
    return [n[0] * k, n[1] * k, n[2] * k];
  };
}

export const v3 = { sub, dot, cross, len, norm };
