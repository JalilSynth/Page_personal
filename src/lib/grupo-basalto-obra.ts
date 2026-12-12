/**
 * Lógica pura de la obra 3D de «Grupo Basalto» (sitio de muestra): retícula del edificio, calendario de
 * cada nivel según el avance del scroll, a dónde apunta la grúa, órbita de la cámara, celosías de la grúa y
 * la decisión 3D/respaldo. Sin three.js ni DOM: la usan la escena (src/scene/grupo-basalto-obra.ts), el
 * chunk de movimiento y las pruebas. Unidades: metros; y hacia arriba; el frente del edificio mira a +z.
 */
import { clamp01, segment } from './grupo-basalto-motion';

export type V3 = [number, number, number];

/** Edificio de 6 niveles, 4 × 2 crujías de 4 m (como el alzado SVG: 6 niveles y 5 ejes de columnas al frente). */
export const OBRA = {
  levels: 6,
  baysX: 4,
  baysZ: 2,
  bay: 4,
  levelH: 3.2,
  slabT: 0.3,
  col: 0.5,
  /** Espesor de la losa de cimentación; los niveles arrancan en su cara superior. */
  found: 0.6,
  /** Grúa torre: base, altura del mástil, pluma y contrapluma. */
  crane: { x: 12, z: -7, height: 24, jib: 24, counter: 7, mast: 1.4 },
} as const;

export const halfX = (OBRA.baysX * OBRA.bay) / 2;
export const halfZ = (OBRA.baysZ * OBRA.bay) / 2;

/** Cota de arranque del nivel k (0 = planta baja); k = levels es la azotea. */
export const levelBase = (k: number) => OBRA.found + k * OBRA.levelH;

/** Ejes de columnas en planta: (baysX + 1) × (baysZ + 1) puntos [x, z]. */
export function columnGrid(): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let i = 0; i <= OBRA.baysX; i++) for (let j = 0; j <= OBRA.baysZ; j++) out.push([-halfX + i * OBRA.bay, -halfZ + j * OBRA.bay]);
  return out;
}

export interface Bay { x: number; z: number; w: number; rotY: number; stone: boolean }

/**
 * Crujías de fachada de un nivel: frente y fondo con piedra en los extremos y vidrio al centro (igual que el
 * alzado), costados alternando piedra y vidrio por nivel. x/z = centro del paño en el paramento exterior.
 */
export function facadeBays(level: number, inset = 0.45): Bay[] {
  const out: Bay[] = [];
  for (const side of [1, -1]) {
    for (let b = 0; b < OBRA.baysX; b++) {
      out.push({ x: -halfX + (b + 0.5) * OBRA.bay, z: side * (halfZ + inset), w: OBRA.bay, rotY: side > 0 ? 0 : Math.PI, stone: b === 0 || b === OBRA.baysX - 1 });
    }
    for (let b = 0; b < OBRA.baysZ; b++) {
      out.push({ x: side * (halfX + inset), z: -halfZ + (b + 0.5) * OBRA.bay, w: OBRA.bay, rotY: side * Math.PI / 2, stone: (b + level) % 2 === 0 });
    }
  }
  return out;
}

export const easeOutCubic = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);
export const smoothstep = (t: number) => { const k = clamp01(t); return k * k * (3 - 2 * k); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * Calendario de la obra sobre el avance p (0..1). Los cortes coinciden con stageName():
 * terreno < 0.2 ≤ estructura < 0.62 ≤ fachada y vidrio. Cada nivel tiene su tramo y se traslapa con el siguiente.
 */
export const PLAN = {
  stakes: [0, 0.08],
  found: [0.02, 0.16],
  crane: [0.04, 0.2],
  struct: { from: 0.16, to: 0.62, dur: 0.14 },
  skin: { from: 0.6, to: 0.98, dur: 0.12 },
} as const;

/** Tramo local 0..1 del nivel k dentro de una fase escalonada. */
function staggered(p: number, k: number, ph: { from: number; to: number; dur: number }): number {
  const step = (ph.to - ph.from - ph.dur) / (OBRA.levels - 1);
  const a = ph.from + k * step;
  return segment(p, a, a + ph.dur);
}

export interface ObraState {
  stakes: number;
  found: number;
  crane: number;
  /** Avance 0..1 de columnas + losa de cada nivel. */
  struct: number[];
  /** Avance 0..1 de paneles y vidrio de cada nivel. */
  skin: number[];
}

export function obraAt(p: number): ObraState {
  const q = clamp01(p);
  const lv = Array.from({ length: OBRA.levels }, (_, k) => k);
  return {
    stakes: segment(q, PLAN.stakes[0], PLAN.stakes[1]),
    found: segment(q, PLAN.found[0], PLAN.found[1]),
    crane: segment(q, PLAN.crane[0], PLAN.crane[1]),
    struct: lv.map((k) => staggered(q, k, PLAN.struct)),
    skin: lv.map((k) => staggered(q, k, PLAN.skin)),
  };
}

/** Pieza que entra desde abajo con ease-out: escala vertical y cuánto le falta por subir (metros). */
export function riseIn(t: number, drop: number): { scale: number; dy: number } {
  const e = easeOutCubic(t);
  return { scale: Math.max(e, 0.001), dy: -(1 - e) * drop };
}

/** Puntos de trabajo en planta, uno por nivel: la pluma barre de un lado a otro del edificio. */
const workX = (k: number) => -halfX + OBRA.bay * (0.5 + ((k * 5) % OBRA.baysX));

/** Interpola entre puntos de trabajo con un fraccionario u (0..levels) y suavizado entre niveles. */
function workPoint(u: number): number {
  const i = Math.min(Math.floor(u), OBRA.levels - 1);
  const t = smoothstep(u - i);
  return lerp(workX(i), workX(Math.min(i + 1, OBRA.levels - 1)), t);
}

/**
 * A dónde va el gancho: durante la estructura, sobre las columnas del nivel que se está colando; durante
 * la fachada, frente al nivel que se está forrando; al terminar, en reposo junto al mástil. Continuo en p.
 */
export function hookTarget(p: number): V3 {
  const q = clamp01(p);
  const s = segment(q, PLAN.struct.from, PLAN.struct.to) * OBRA.levels;
  const f = segment(q, PLAN.skin.from, PLAN.skin.to) * OBRA.levels;
  const st: V3 = [workPoint(s), levelBase(Math.min(s + 1, OBRA.levels)) + 1.2, 0];
  const sk: V3 = [workPoint(f), levelBase(Math.min(f, OBRA.levels - 1)) + 2.4, halfZ + 2];
  const toSkin = smoothstep(segment(q, PLAN.skin.from, PLAN.skin.from + 0.08));
  let out: V3 = [lerp(st[0], sk[0], toSkin), lerp(st[1], sk[1], toSkin), lerp(st[2], sk[2], toSkin)];
  const park = smoothstep(segment(q, 0.96, 1));
  const rest: V3 = [OBRA.crane.x - 8, OBRA.crane.height - 6, OBRA.crane.z + 1];
  out = [lerp(out[0], rest[0], park), lerp(out[1], rest[1], park), lerp(out[2], rest[2], park)];
  return out;
}

/** Giro de la pluma (rotation.y) y radio del carro para alcanzar el punto [x, z]. El radio se acota a la pluma. */
export function jibAim(x: number, z: number): { angle: number; radius: number } {
  const dx = x - OBRA.crane.x, dz = z - OBRA.crane.z;
  return { angle: Math.atan2(-dz, dx), radius: Math.min(Math.max(Math.hypot(dx, dz), 3), OBRA.crane.jib - 1) };
}

/** Centro de la órbita: entre el edificio y la grúa, a media altura. */
export const ORBIT_TARGET: V3 = [2, 11.5, -1.5];
export const ORBIT_RADIUS = 52;

/** Cámara: rodea la obra despacio (de frente-izquierda a frente-derecha) y baja de vista aérea a casi peatonal. */
export function cameraAt(p: number): { pos: V3; target: V3 } {
  const e = smoothstep(clamp01(p));
  const az = lerp(-0.62, 0.48, e);
  const el = lerp(0.46, 0.16, e);
  const [tx, ty, tz] = ORBIT_TARGET;
  const r = ORBIT_RADIUS;
  return { pos: [tx + r * Math.cos(el) * Math.sin(az), ty + r * Math.sin(el), tz + r * Math.cos(el) * Math.cos(az)], target: [tx, lerp(ty - 2.5, ty, e), tz] };
}

/**
 * Celosía de sección cuadrada a lo largo de +y (de 0 a `len`): 4 montantes, anillos y una diagonal en zigzag
 * por cara. Devuelve barras [inicio, fin]; la escena las vuelve cajas delgadas (InstancedMesh).
 */
export function latticeMembers(len: number, w: number, step: number): Array<[V3, V3]> {
  const h = w / 2;
  const corners: Array<[number, number]> = [[-h, -h], [h, -h], [h, h], [-h, h]];
  const out: Array<[V3, V3]> = corners.map(([x, z]) => [[x, 0, z], [x, len, z]]);
  const n = Math.max(1, Math.round(len / step));
  const dy = len / n;
  for (let i = 0; i <= n; i++) {
    const y = i * dy;
    for (let c = 0; c < 4; c++) {
      const [ax, az] = corners[c]!, [bx, bz] = corners[(c + 1) % 4]!;
      out.push([[ax, y, az], [bx, y, bz]]);
      if (i < n) {
        const flip = (i + c) % 2 === 0;
        out.push(flip ? [[ax, y, az], [bx, y + dy, bz]] : [[bx, y, bz], [ax, y + dy, az]]);
      }
    }
  }
  return out;
}

/** Acerca `cur` a `target` con suavizado exponencial (independiente de los fps); llega exacto al estar cerca. */
export function approach(cur: number, target: number, dtMs: number, rate = 5): number {
  const next = cur + (target - cur) * (1 - Math.exp(-rate * Math.min(dtMs, 100) / 1000));
  return Math.abs(target - next) < 0.0005 ? target : next;
}

export interface Caps { reduced: boolean; webgl2: boolean; deviceMemory?: number | undefined; saveData?: boolean | undefined }

/**
 * ¿Escena 3D o póster fijo? Respaldo SOLO con movimiento reducido, sin WebGL2, ≤ 2 GB o Save-Data. No mira
 * hardwareConcurrency ni 4 GB: los teléfonos buenos reportan cifras redondeadas a la baja.
 */
export function wants3d(c: Caps): boolean {
  return !c.reduced && c.webgl2 && (c.deviceMemory ?? 8) > 2 && c.saveData !== true;
}
