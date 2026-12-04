/**
 * Núcleo de la demo `forecast-lab`: serie de demanda sintética, dos modelos (naive estacional
 * y Holt-Winters aditivo), intervalos de predicción, backtesting de origen móvil y métricas.
 * TypeScript puro, sin DOM, con pruebas en forecast.test.ts.
 *
 * Métricas (las mismas de la ficha del servicio `forecasting`):
 *   WAPE     = Σ|real − pronóstico| / Σ|real|, agrupado sobre todas las ventanas y meses del horizonte.
 *   MASE     = MAE / MAE del naive estacional dentro de la muestra de entrenamiento, promedio por ventana.
 *   Cobertura = fracción de valores reales que cae dentro del intervalo (80 % y 95 %), para los dos
 *               métodos de intervalo: normal (analítico) y conformal (calibrado en validación).
 *
 * Calibración conformal (split conformal normalizado, ver Angelopoulos y Bates, 2021):
 *   Para cada ventana con origen o, el conjunto de validación son pronósticos hechos desde orígenes
 *   anteriores o' (los CAL_ORIGINS + H − 1 más recientes, con o' ≥ 2m) cuyo mes objetivo ya se observó
 *   antes de o: nada del periodo de prueba entra en la calibración. Puntaje: s = |real − pronóstico| / σ_h,
 *   con σ_h la desviación del propio modelo a ese horizonte (así se juntan horizontes distintos).
 *   Cuantil: el k-ésimo menor de n puntajes, k = ⌈(n + 1)·nivel⌉. Intervalo: pronóstico ± q·σ_h.
 *   Si k > n (validación demasiado corta) se usa el máximo y se marca `short`.
 *
 * Concesiones declaradas:
 *   - Holt-Winters se ajusta con una rejilla gruesa de (α, β, γ) minimizando el error de un paso;
 *     no es el optimizador de statsforecast ni de Prophet.
 *   - Los intervalos normales asumen errores normales y usan la varianza analítica de ETS(A,A,A)
 *     (Hyndman et al., 2008) y la del naive estacional. Los conformales solo reescalan esa σ_h con
 *     errores fuera de muestra; su garantía de cobertura supone intercambiabilidad, que en una serie
 *     temporal se cumple solo de forma aproximada. Por eso la demo muestra la cobertura observada.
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
  /** Desviación estándar del error a cada horizonte (la usa la calibración conformal). */
  sigma: number[];
  lo80: number[];
  hi80: number[];
  lo95: number[];
  hi95: number[];
}

function withIntervals(point: number[], sigma: number[]): Forecast {
  const band = (z: number, sign: 1 | -1) => point.map((p, h) => Math.max(0, p + sign * z * sigma[h]!));
  return {
    point,
    sigma,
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

/* ---------- calibración conformal ---------- */

export type IntervalMethod = 'conformal' | 'normal';
export const INTERVAL_METHODS: IntervalMethod[] = ['conformal', 'normal'];
/** Orígenes de validación: dos años (más los H − 1 que solo aportan horizontes cortos). */
export const CAL_ORIGINS = 24;

/** Cuantil conformal: k-ésimo menor, k = ⌈(n + 1)·nivel⌉. `short` si k > n (se usa el máximo). */
export function conformalQuantile(scores: number[], level: number): { q: number; short: boolean } {
  const n = scores.length;
  if (!n) return { q: NaN, short: true };
  const sorted = [...scores].sort((a, b) => a - b);
  const k = Math.ceil((n + 1) * level);
  return k > n ? { q: sorted[n - 1]!, short: true } : { q: sorted[k - 1]!, short: false };
}

export interface Calibration {
  /** Puntajes de validación usados. */
  n: number;
  q80: number;
  q95: number;
  /** Validación demasiado corta para garantizar el nivel (se usó el máximo). */
  short: boolean;
}

type Cache = Map<number, Forecast>;
const cached = (cache: Cache, model: ModelId, y: number[], o: number, h: number, m: number) => {
  let f = cache.get(o);
  if (!f) {
    f = forecastWith(model, y.slice(0, o), h, m);
    cache.set(o, f);
  }
  return f;
};

/** Puntajes normalizados |real − pronóstico| / σ_h de orígenes anteriores a `origin` (sin mirar el futuro). */
export function calibrationScores(y: number[], model: ModelId, origin: number, horizon: number, m: number = SEASON, cache: Cache = new Map()): number[] {
  const scores: number[] = [];
  const first = Math.max(2 * m, origin - (CAL_ORIGINS + horizon - 1));
  for (let o = first; o < origin; o++) {
    const f = cached(cache, model, y, o, horizon, m);
    for (let h = 1; h <= Math.min(horizon, origin - o); h++) {
      const sd = f.sigma[h - 1]!;
      if (sd > 0) scores.push(Math.abs(y[o + h - 1]! - f.point[h - 1]!) / sd);
    }
  }
  return scores;
}

/** Intervalos conformales: mismo pronóstico puntual, σ_h reescalada con los cuantiles de validación. */
export function conformalize(f: Forecast, scores: number[]): { forecast: Forecast; cal: Calibration } {
  const c80 = conformalQuantile(scores, 0.8);
  const c95 = conformalQuantile(scores, 0.95);
  const band = (q: number, sign: 1 | -1) => f.point.map((p, h) => Math.max(0, p + sign * q * f.sigma[h]!));
  return {
    forecast: { point: f.point, sigma: f.sigma, lo80: band(c80.q, -1), hi80: band(c80.q, 1), lo95: band(c95.q, -1), hi95: band(c95.q, 1) },
    cal: { n: scores.length, q80: c80.q, q95: c95.q, short: c80.short || c95.short },
  };
}

/* ---------- backtesting ---------- */

export interface Fold {
  /** Número de meses visibles para el modelo (entrenamiento = y[0..origin)). */
  origin: number;
  actual: number[];
  /** Pronóstico con intervalos normales (analíticos). */
  forecast: Forecast;
  /** Mismo pronóstico con intervalos conformales calibrados en validación. */
  conformal: Forecast;
  cal: Calibration;
}

export interface Metrics {
  wape: number;
  mase: number;
  /** Cobertura observada del intervalo normal. */
  cov80: number;
  cov95: number;
  /** Cobertura observada del intervalo conformal. */
  ccov80: number;
  ccov95: number;
  /** Menor número de puntajes de validación entre las ventanas, y si alguna quedó corta. */
  calN: number;
  calShort: boolean;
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

/** Intervalo del método elegido en una ventana. */
export const intervalOf = (f: Fold, method: IntervalMethod): Forecast => (method === 'conformal' ? f.conformal : f.forecast);

export function backtest(y: number[], model: ModelId, opt: BacktestOptions, m: number = SEASON): BacktestResult {
  const { horizon, windows, origin } = opt;
  const { min, max } = originRange(y.length, horizon, windows, m);
  if (origin < min || origin > max) throw new RangeError(`origen fuera de rango [${min}, ${max}]`);
  const cache: Cache = new Map();
  const folds: Fold[] = [];
  for (let k = windows - 1; k >= 0; k--) {
    const o = origin - k;
    const forecast = cached(cache, model, y, o, horizon, m);
    const { forecast: conformal, cal } = conformalize(forecast, calibrationScores(y, model, o, horizon, m, cache));
    folds.push({ origin: o, actual: y.slice(o, o + horizon), forecast, conformal, cal });
  }
  const A = folds.flatMap((f) => f.actual);
  const F = folds.flatMap((f) => f.forecast.point);
  const cov = (pick: (f: Fold) => Forecast, lvl: Level) =>
    coverage(A, folds.flatMap((f) => (lvl === 80 ? pick(f).lo80 : pick(f).lo95)), folds.flatMap((f) => (lvl === 80 ? pick(f).hi80 : pick(f).hi95)));
  const metrics: Metrics = {
    wape: wape(A, F),
    mase: mean(folds.map((f) => mase(f.actual, f.forecast.point, y.slice(0, f.origin), m)).filter(Number.isFinite)),
    cov80: cov((f) => f.forecast, 80),
    cov95: cov((f) => f.forecast, 95),
    ccov80: cov((f) => f.conformal, 80),
    ccov95: cov((f) => f.conformal, 95),
    calN: Math.min(...folds.map((f) => f.cal.n)),
    calShort: folds.some((f) => f.cal.short),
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
