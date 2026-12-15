/**
 * Explicación interactiva de Lever (plan 2026-12-13-estilo-visual-portafolio): un mundo sintético pequeño,
 * con efecto real conocido, para ver por qué «controlar por todas las columnas» sesga el efecto.
 * Es una simulación ilustrativa en el navegador, NO son resultados de LeverBench (esos van del README).
 *
 * Modelo causal (lineal, 20,000 clientes, semilla fija):
 *   C ~ N(0, 1)                       compras previas (confusor: causa el cupón y el gasto)
 *   T ~ Bernoulli(σ(1.2·C))           recibió el cupón (tratamiento)
 *   M = 1.0·T + N(0, 0.6²)            visitas después del cupón (mediador: T → M → Y)
 *   Y = 0.2·T + 0.3·M + 0.8·C + N(0, 1)   gasto (resultado)
 *   K = 0.8·T + 0.8·Y + N(0, 0.6²)    dejó reseña (colisionador: T → K ← Y)
 * Efecto total real de T sobre Y: 0.2 + 0.3·1.0 = 0.5.
 * La estimación es el coeficiente de T en la regresión lineal (MCO) de Y sobre T y los controles elegidos.
 */
import { rng } from './sky';

export const TRUE_EFFECT = 0.5;
export type Control = 'C' | 'M' | 'K';
export const CONTROLS: readonly Control[] = ['C', 'M', 'K'];
/** Papel de cada variable: solo el confusor es un buen control. */
export const ROLE: Record<Control, 'confounder' | 'mediator' | 'collider'> = { C: 'confounder', M: 'mediator', K: 'collider' };

export interface World { n: number; T: Float64Array; Y: Float64Array; X: Record<Control, Float64Array> }

/** Normal estándar por Box-Muller. */
const gauss = (r: () => number) => {
  const u = 1 - r();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
};

export function makeWorld(n = 20000, seed = 2026): World {
  const r = rng(seed);
  const T = new Float64Array(n), Y = new Float64Array(n), C = new Float64Array(n), M = new Float64Array(n), K = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const c = gauss(r);
    const t = r() < 1 / (1 + Math.exp(-1.2 * c)) ? 1 : 0;
    const m = t + 0.6 * gauss(r);
    const y = 0.2 * t + 0.3 * m + 0.8 * c + gauss(r);
    const k = 0.8 * t + 0.8 * y + 0.6 * gauss(r);
    C[i] = c; T[i] = t; M[i] = m; Y[i] = y; K[i] = k;
  }
  return { n, T, Y, X: { C, M, K } };
}

/** Resuelve A·x = b (A simétrica definida positiva, pequeña) por eliminación gaussiana con pivoteo parcial. */
export function solve(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]!]);
  for (let k = 0; k < n; k++) {
    let p = k;
    for (let i = k + 1; i < n; i++) if (Math.abs(M[i]![k]!) > Math.abs(M[p]![k]!)) p = i;
    [M[k], M[p]] = [M[p]!, M[k]!];
    for (let i = k + 1; i < n; i++) {
      const f = M[i]![k]! / M[k]![k]!;
      for (let j = k; j <= n; j++) M[i]![j]! -= f * M[k]![j]!;
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let s = M[i]![n]!;
    for (let j = i + 1; j < n; j++) s -= M[i]![j]! * x[j]!;
    x[i] = s / M[i]![i]!;
  }
  return x;
}

/** Coeficiente de T en MCO de Y ~ 1 + T + controles. */
export function estimate(w: World, controls: readonly Control[]): number {
  const cols = [null, w.T, ...controls.map((c) => w.X[c])];
  const p = cols.length;
  const A = Array.from({ length: p }, () => new Array<number>(p).fill(0));
  const b = new Array<number>(p).fill(0);
  const v = new Array<number>(p);
  for (let i = 0; i < w.n; i++) {
    for (let j = 0; j < p; j++) v[j] = cols[j] ? cols[j]![i]! : 1;
    for (let j = 0; j < p; j++) {
      b[j]! += v[j]! * w.Y[i]!;
      for (let k = j; k < p; k++) A[j]![k]! += v[j]! * v[k]!;
    }
  }
  for (let j = 0; j < p; j++) for (let k = 0; k < j; k++) A[j]![k] = A[k]![j]!;
  return solve(A, b)[1]!;
}

/** Las 8 combinaciones de controles, con su estimación (para el HTML sin JS y las pruebas). */
export function allEstimates(w: World = makeWorld()): Record<string, number> {
  const out: Record<string, number> = {};
  for (let mask = 0; mask < 8; mask++) {
    const cs = CONTROLS.filter((_, i) => mask & (1 << i));
    out[cs.join('') || 'none'] = estimate(w, cs);
  }
  return out;
}
