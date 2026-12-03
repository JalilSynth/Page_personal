/**
 * Núcleo de la demo `forecast-lab`: serie de demanda sintética, dos modelos (naive estacional
 * y Holt-Winters aditivo), intervalos de predicción, backtesting de origen móvil y métricas.
 * TypeScript puro, sin DOM, con pruebas en forecast.test.ts.
 *
 * Métricas (las mismas de la ficha del servicio `forecasting`):
 *   WAPE     = Σ|real − pronóstico| / Σ|real|, agrupado sobre todas las ventanas y meses del horizonte.
 *   MASE     = MAE / MAE del naive estacional dentro de la muestra de entrenamiento, promedio por ventana.
 *   Cobertura = fracción de valores reales que cae dentro del intervalo (80 % y 95 %).
 *
 * Concesiones declaradas:
 *   - Holt-Winters se ajusta con una rejilla gruesa de (α, β, γ) minimizando el error de un paso;
 *     no es el optimizador de statsforecast ni de Prophet.
 *   - Los intervalos asumen errores normales y usan la varianza analítica de ETS(A,A,A)
 *     (Hyndman et al., 2008) y la del naive estacional; no son conformales.
 */
import { gauss, prng } from './prng';

export const SEASON = 12;
export const SERIES_LENGTH = 72;
export const SERIES_START = { year: 2020, month: 11 }; // 2020-12 (mes 0-based)
export const SERIES_SEED = 20261203;
export const Z = { 80: 1.2815515655446004, 95: 1.959963984540054 } as const;
export type Level = keyof typeof Z;
export type ModelId = 'snaive' | 'hw';
export const MODELS: ModelId[] = ['snaive', 'hw'];

/** Etiqueta AAAA-MM del mes i de la serie. */
export function monthLabel(i: number): string {
  return new Date(Date.UTC(SERIES_START.year, SERIES_START.month + i, 1)).toISOString().slice(0, 7);
}

/** Demanda mensual (unidades) de un SKU ficticio: tendencia, estacionalidad anual, ruido y una promoción. */
export function generateDemand(seed: number = SERIES_SEED, n: number = SERIES_LENGTH): number[] {
  const r = prng(seed);
  // Factor estacional por mes calendario (ene..dic): pico en diciembre y un repunte en mayo.
  const seasonal = [0.9, 0.88, 0.95, 0.97, 1.08, 1.0, 0.94, 0.93, 0.98, 1.02, 1.12, 1.28];
  return Array.from({ length: n }, (_, i) => {
    const calMonth = (SERIES_START.month + i) % 12;
    const level = 1000 * Math.exp(0.007 * i);
    const promo = i === 41 ? 1.18 : 1;
    return Math.round(level * seasonal[calMonth]! * promo * Math.exp(0.06 * gauss(r)));
  });
}

export interface Forecast {
  point: number[];
  lo80: number[];
  hi80: number[];
  lo95: number[];
  hi95: number[];
}

function withIntervals(point: number[], sigma: number[]): Forecast {
  const band = (z: number, sign: 1 | -1) => point.map((p, h) => Math.max(0, p + sign * z * sigma[h]!));
  return {
    point,
    lo80: band(Z[80], -1),
    hi80: band(Z[80], 1),
    lo95: band(Z[95], -1),
    hi95: band(Z[95], 1),
  };
}

const sqrt0 = (v: number) => Math.sqrt(Math.max(v, 0));

/** Naive estacional: el valor del mismo mes del año anterior. σ_h² = σ²(k + 1), k = ⌊(h−1)/m⌋. */
export function seasonalNaive(y: number[], h: number, m: number = SEASON): Forecast {
  const n = y.length;
  let ss = 0;
  let cnt = 0;
  for (let t = m; t < n; t++) {
    ss += (y[t]! - y[t - m]!) ** 2;
    cnt++;
  }
  const sigma = sqrt0(ss / Math.max(cnt, 1));
  const point = Array.from({ length: h }, (_, i) => y[n - m + (i % m)]!);
  return withIntervals(point, Array.from({ length: h }, (_, i) => sigma * Math.sqrt(Math.floor(i / m) + 1)));
}

export interface HwParams {
  alpha: number;
  beta: number;
  gamma: number;
}

interface HwState {
  level: number;
  trend: number;
  seasonal: number[]; // ventana circular de m valores; seasonal[t % m] es el del mes t
  sse: number;
  count: number;
}

function runHw(y: number[], p: HwParams, m: number): HwState {
  const first = y.slice(0, m).reduce((s, v) => s + v, 0) / m;
  const second = y.slice(m, 2 * m).reduce((s, v) => s + v, 0) / m;
  const trend0 = (second - first) / m;
  let level = first + (trend0 * (m - 1)) / 2;
  let trend = trend0;
  const seasonal = Array.from({ length: m }, (_, i) => y[i]! - (first + trend0 * (i - (m - 1) / 2)));
  let sse = 0;
  let count = 0;
  for (let t = m; t < y.length; t++) {
    const s = seasonal[t % m]!;
    const e = y[t]! - (level + trend + s);
    sse += e * e;
    count++;
    level += trend + p.alpha * e;
    trend += p.beta * e;
    seasonal[t % m] = s + p.gamma * e;
  }
  return { level, trend, seasonal, sse, count };
}

const ALPHAS = [0.05, 0.15, 0.3, 0.5, 0.7];
const BETAS = [0.001, 0.01, 0.03, 0.08];
const GAMMAS = [0.05, 0.15, 0.3, 0.5];

/** Rejilla gruesa con las restricciones de ETS: β < α y γ < 1 − α. */
export function fitHoltWinters(y: number[], m: number = SEASON): HwParams {
  let best: HwParams = { alpha: 0.3, beta: 0.01, gamma: 0.15 };
  let bestSse = Infinity;
  for (const alpha of ALPHAS)
    for (const beta of BETAS)
      for (const gamma of GAMMAS) {
        if (beta >= alpha || gamma >= 1 - alpha) continue;
        const { sse } = runHw(y, { alpha, beta, gamma }, m);
        if (sse < bestSse) {
          bestSse = sse;
          best = { alpha, beta, gamma };
        }
      }
  return best;
}

/** Holt-Winters aditivo. σ_h² = σ²[1 + Σ_{j<h} c_j²], c_j = α + βj + γ·1[j mod m = 0]. */
export function holtWinters(y: number[], h: number, m: number = SEASON, params?: HwParams): Forecast {
  const p = params ?? fitHoltWinters(y, m);
  const st = runHw(y, p, m);
  const sigma1 = sqrt0(st.sse / Math.max(st.count, 1));
  const n = y.length;
  const point: number[] = [];
  const sigma: number[] = [];
  let acc = 1;
  for (let i = 1; i <= h; i++) {
    point.push(Math.max(0, st.level + i * st.trend + st.seasonal[(n + i - 1) % m]!));
    sigma.push(sigma1 * Math.sqrt(acc));
    const c = p.alpha + p.beta * i + (i % m === 0 ? p.gamma : 0);
    acc += c * c;
  }
  return withIntervals(point, sigma);
}

export function forecastWith(model: ModelId, y: number[], h: number, m: number = SEASON): Forecast {
  return model === 'hw' ? holtWinters(y, h, m) : seasonalNaive(y, h, m);
}

/* ---------- métricas ---------- */

export function wape(actual: number[], forecast: number[]): number {
  let err = 0;
  let tot = 0;
  actual.forEach((a, i) => {
    err += Math.abs(a - forecast[i]!);
    tot += Math.abs(a);
  });
  return tot > 0 ? err / tot : NaN;
}

/** MAE del pronóstico dividido por el MAE del naive estacional de lag m en `train`. NaN si ese MAE es 0. */
export function mase(actual: number[], forecast: number[], train: number[], m: number = SEASON): number {
  const mae = actual.reduce((s, a, i) => s + Math.abs(a - forecast[i]!), 0) / actual.length;
  let d = 0;
  let c = 0;
  for (let t = m; t < train.length; t++) {
    d += Math.abs(train[t]! - train[t - m]!);
    c++;
  }
  const scale = c > 0 ? d / c : 0;
  return scale > 0 ? mae / scale : NaN;
}

/** Fracción de `actual` dentro de [lo, hi] (ambos extremos incluidos). Siempre entre 0 y 1. */
export function coverage(actual: number[], lo: number[], hi: number[]): number {
  if (!actual.length) return NaN;
  const inside = actual.filter((a, i) => a >= lo[i]! && a <= hi[i]!).length;
  return inside / actual.length;
}

/* ---------- backtesting ---------- */

export interface Fold {
  /** Número de meses visibles para el modelo (entrenamiento = y[0..origin)). */
  origin: number;
  actual: number[];
  forecast: Forecast;
}

export interface Metrics {
  wape: number;
  mase: number;
  cov80: number;
  cov95: number;
  /** Número de pronósticos puntuales evaluados (ventanas × horizonte). */
  points: number;
}

export interface BacktestResult {
  folds: Fold[];
  metrics: Metrics;
}

export interface BacktestOptions {
  horizon: number;
  /** Número de ventanas (orígenes consecutivos, el último es `origin`). */
  windows: number;
  /** Meses visibles en la última ventana. */
  origin: number;
}

/** Rango válido del origen: al menos dos temporadas para entrenar la primera ventana y `horizon` meses reales después. */
export function originRange(n: number, horizon: number, windows: number, m: number = SEASON): { min: number; max: number } {
  return { min: 2 * m + windows - 1, max: n - horizon };
}

export function backtest(y: number[], model: ModelId, opt: BacktestOptions, m: number = SEASON): BacktestResult {
  const { horizon, windows, origin } = opt;
  const { min, max } = originRange(y.length, horizon, windows, m);
  if (origin < min || origin > max) throw new RangeError(`origen fuera de rango [${min}, ${max}]`);
  const folds: Fold[] = [];
  for (let k = windows - 1; k >= 0; k--) {
    const o = origin - k;
    folds.push({ origin: o, actual: y.slice(o, o + horizon), forecast: forecastWith(model, y.slice(0, o), horizon, m) });
  }
  const A = folds.flatMap((f) => f.actual);
  const F = folds.flatMap((f) => f.forecast.point);
  const metrics: Metrics = {
    wape: wape(A, F),
    mase: mean(folds.map((f) => mase(f.actual, f.forecast.point, y.slice(0, f.origin), m)).filter(Number.isFinite)),
    cov80: coverage(A, folds.flatMap((f) => f.forecast.lo80), folds.flatMap((f) => f.forecast.hi80)),
    cov95: coverage(A, folds.flatMap((f) => f.forecast.lo95), folds.flatMap((f) => f.forecast.hi95)),
    points: A.length,
  };
  return { folds, metrics };
}

function mean(v: number[]): number {
  return v.length ? v.reduce((s, x) => s + x, 0) / v.length : NaN;
}

export interface LabResult {
  model: BacktestResult;
  baseline: BacktestResult;
  /** 1 − WAPE(modelo) / WAPE(naive estacional). Positivo = el modelo le gana a la línea base. */
  gain: number;
}

export function runLab(y: number[], model: ModelId, opt: BacktestOptions): LabResult {
  const m = backtest(y, model, opt);
  const b = model === 'snaive' ? m : backtest(y, 'snaive', opt);
  return { model: m, baseline: b, gain: 1 - m.metrics.wape / b.metrics.wape };
}
