/**
 * Física del plano de interacción del hero (fase 1). TypeScript puro, sin
 * three.js ni DOM, para poder probarla con Vitest.
 *
 * Traslación: el cursor es una masa puntual. Newton con suavizado de Plummer,
 *   a = -μ (r - c) / (|r - c|² + ε²)^(3/2),  μ = G·M,
 *   integrado con Verlet de velocidad a paso fijo (1/120 s, acumulador).
 * Rotación: cuerpo rígido libre, ecuaciones de Euler I·ω' = (I·ω) × ω con los
 *   momentos principales de un elipsoide, punto medio; orientación en cuaterniones.
 *   La gravedad de una masa puntual no ejerce par, así que cada roca conserva
 *   el giro de su estado inicial.
 *
 * Concesiones declaradas (no son física):
 *   - ε (suavizado) evita la singularidad cuando el cursor toca una roca.
 *   - v_max (tope de rapidez) y el reingreso por su carril al salir de pantalla.
 *   - Sin gravedad entre rocas ni colisiones.
 */
import { rng } from './sky';

export type Vec2 = { x: number; y: number };
export type Vec3 = [number, number, number];
/** Cuaternión [w, x, y, z]. */
export type Quat = [number, number, number, number];

export interface Lane {
  /** Altura en pantalla del carril (unidades del mundo). */
  y: number;
  /** Velocidad de crucero, negativa: de derecha a izquierda. */
  vx: number;
}

export interface Body {
  r: Vec2;
  v: Vec2;
  /** Momentos principales de inercia por unidad de masa. */
  I: Vec3;
  /** Velocidad angular en el marco del cuerpo. */
  w: Vec3;
  q: Quat;
  lane: Lane;
  /** Semiejes del elipsoide (para la malla). */
  axes: Vec3;
}

export interface SimParams {
  mu: number;
  eps: number;
  vmax: number;
  dt: number;
  /** Ancho y alto del mundo visible. */
  width: number;
  height: number;
}

/** Parámetros del prototipo aprobado (spec UNSC). */
export const DEFAULTS: SimParams = { mu: 6, eps: 0.35, vmax: 5, dt: 1 / 120, width: 17.8, height: 10 };

// ---------- traslación ----------

export function accel(r: Vec2, cursor: Vec2 | null, p: Pick<SimParams, 'mu' | 'eps'>): Vec2 {
  if (!cursor) return { x: 0, y: 0 };
  const dx = cursor.x - r.x;
  const dy = cursor.y - r.y;
  const d2 = dx * dx + dy * dy + p.eps * p.eps;
  const k = p.mu / (d2 * Math.sqrt(d2));
  return { x: k * dx, y: k * dy };
}

/** Energía mecánica por unidad de masa con el potencial de Plummer. */
export function energy(b: Body, cursor: Vec2, p: Pick<SimParams, 'mu' | 'eps'>): number {
  const dx = cursor.x - b.r.x;
  const dy = cursor.y - b.r.y;
  return 0.5 * (b.v.x * b.v.x + b.v.y * b.v.y) - p.mu / Math.sqrt(dx * dx + dy * dy + p.eps * p.eps);
}

// ---------- rotación ----------

/** ω' de las ecuaciones de Euler sin par externo. */
export function omegaDot(w: Vec3, I: Vec3): Vec3 {
  return [
    ((I[1] - I[2]) * w[1] * w[2]) / I[0],
    ((I[2] - I[0]) * w[2] * w[0]) / I[1],
    ((I[0] - I[1]) * w[0] * w[1]) / I[2],
  ];
}

/** Magnitud del momento angular |I·ω| (invariante en rotación libre). */
export function angularMomentum(b: Body): number {
  const [a, c, d] = [b.I[0] * b.w[0], b.I[1] * b.w[1], b.I[2] * b.w[2]];
  return Math.hypot(a, c, d);
}

/** Energía de rotación ½ Σ I ω² (invariante en rotación libre). */
export function rotEnergy(b: Body): number {
  return 0.5 * (b.I[0] * b.w[0] ** 2 + b.I[1] * b.w[1] ** 2 + b.I[2] * b.w[2] ** 2);
}

function qmul(a: Quat, b: Quat): Quat {
  return [
    a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
    a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
    a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
    a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0],
  ];
}

function qnorm(q: Quat): Quat {
  const n = Math.hypot(q[0], q[1], q[2], q[3]);
  return [q[0] / n, q[1] / n, q[2] / n, q[3] / n];
}

function rotate(b: Body, dt: number) {
  // Punto medio: ω_m = ω + ½dt·ω'(ω);  ω ← ω + dt·ω'(ω_m)
  const k1 = omegaDot(b.w, b.I);
  const wm: Vec3 = [b.w[0] + 0.5 * dt * k1[0], b.w[1] + 0.5 * dt * k1[1], b.w[2] + 0.5 * dt * k1[2]];
  const k2 = omegaDot(wm, b.I);
  b.w = [b.w[0] + dt * k2[0], b.w[1] + dt * k2[1], b.w[2] + dt * k2[2]];
  // Orientación: giro de |ω_m|·dt alrededor de ω_m, en el marco del cuerpo (q ← q·dq).
  const wl = Math.hypot(wm[0], wm[1], wm[2]);
  if (wl > 1e-9) {
    const h = 0.5 * wl * dt;
    const s = Math.sin(h) / wl;
    b.q = qnorm(qmul(b.q, [Math.cos(h), wm[0] * s, wm[1] * s, wm[2] * s]));
  }
}

// ---------- paso ----------

export interface StepOptions {
  /** true: física pura, sin tope de rapidez ni reingreso (para pruebas). */
  free?: boolean;
}

export function step(bodies: Body[], cursor: Vec2 | null, p: SimParams, opts: StepOptions = {}) {
  const { dt } = p;
  for (const b of bodies) {
    const a0 = accel(b.r, cursor, p);
    b.r.x += b.v.x * dt + 0.5 * a0.x * dt * dt;
    b.r.y += b.v.y * dt + 0.5 * a0.y * dt * dt;
    const a1 = accel(b.r, cursor, p);
    b.v.x += 0.5 * (a0.x + a1.x) * dt;
    b.v.y += 0.5 * (a0.y + a1.y) * dt;

    if (!opts.free) {
      const v = Math.hypot(b.v.x, b.v.y);
      if (v > p.vmax) {
        b.v.x *= p.vmax / v;
        b.v.y *= p.vmax / v;
      }
      const hw = p.width / 2;
      const hh = p.height / 2;
      if (b.r.x < -hw - 1 || b.r.x > hw + 1.2 || Math.abs(b.r.y) > hh + 1) {
        // Salió de pantalla: reentra por la derecha en su carril.
        b.r = { x: hw + 1, y: b.lane.y };
        b.v = { x: b.lane.vx, y: 0 };
      }
    }
    rotate(b, dt);
  }
}

/** Integrador de paso fijo: acumula el tiempo real y da pasos de p.dt. */
export class Stepper {
  private bank = 0;
  constructor(
    public bodies: Body[],
    public params: SimParams = DEFAULTS,
    /** Tope de pasos por frame para no entrar en espiral tras una pausa. */
    private maxSteps = 8,
  ) {}
  advance(elapsed: number, cursor: Vec2 | null): number {
    this.bank += elapsed;
    let n = 0;
    while (this.bank >= this.params.dt && n < this.maxSteps) {
      step(this.bodies, cursor, this.params);
      this.bank -= this.params.dt;
      n++;
    }
    if (n === this.maxSteps) this.bank = 0;
    return n;
  }
}

// ---------- estado inicial ----------

/**
 * Rocas con semilla fija. Los carriles se reparten de arriba (lejos, lentas)
 * a abajo (cerca, rápidas); la escena 3D puede pasar los suyos.
 */
export function createBodies(n: number, seed = 4242, p: SimParams = DEFAULTS, lanes?: Lane[]): Body[] {
  const r = rng(seed);
  const rr = (a: number, b: number) => a + (b - a) * r();
  const out: Body[] = [];
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0.5 : i / (n - 1);
    const lane = lanes?.[i] ?? { y: p.height * (0.3 - 0.7 * t), vx: -(0.6 + 1.4 * t) };
    const axes: Vec3 = [rr(0.8, 1.2), rr(0.6, 0.9), rr(0.4, 0.7)];
    const [a, b, c] = axes;
    const s = rr(0.3, 0.9);
    const w: Vec3 = [rr(-1, 1) * s, rr(-1, 1) * s, rr(-1, 1) * s];
    out.push({
      r: { x: rr(-0.5, 0.5) * p.width, y: lane.y },
      v: { x: lane.vx, y: 0 },
      // Elipsoide sólido, por unidad de masa (el factor 1/5 no cambia la dinámica).
      I: [(b * b + c * c) / 5, (a * a + c * c) / 5, (a * a + b * b) / 5],
      w,
      q: qnorm([rr(-1, 1), rr(-1, 1), rr(-1, 1), rr(-1, 1)]),
      lane,
      axes,
    });
  }
  return out;
}
