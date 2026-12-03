import { describe, expect, it } from 'vitest';
import {
  SERIES_LENGTH,
  backtest,
  coverage,
  fitHoltWinters,
  generateDemand,
  holtWinters,
  mase,
  monthLabel,
  originRange,
  runLab,
  seasonalNaive,
  wape,
} from './forecast';

const y = generateDemand();

describe('métricas a mano', () => {
  it('WAPE: |100-110| + |200-180| sobre 300 = 0.1', () => {
    expect(wape([100, 200], [110, 180])).toBeCloseTo(0.1, 12);
  });
  it('WAPE es 0 con pronóstico perfecto y NaN si todo lo real es 0', () => {
    expect(wape([5, 6], [5, 6])).toBe(0);
    expect(wape([0, 0], [1, 1])).toBeNaN();
  });
  it('MASE: MAE 1 sobre el MAE naive (lag 1) de [10,12,11,13] = 5/3 da 0.6', () => {
    expect(mase([10, 12], [11, 11], [10, 12, 11, 13], 1)).toBeCloseTo(0.6, 12);
  });
  it('MASE es NaN si la serie de entrenamiento es perfectamente periódica (escala 0)', () => {
    expect(mase([1], [2], [5, 5, 5, 5], 1)).toBeNaN();
  });
  it('cobertura a mano: 2 de 3 dentro = 2/3; extremos incluidos', () => {
    expect(coverage([1, 5, 9], [0, 0, 0], [2, 4, 10])).toBeCloseTo(2 / 3, 12);
    expect(coverage([2], [2], [2])).toBe(1);
  });
});

describe('serie sintética', () => {
  it('es determinista, positiva y de 72 meses', () => {
    expect(generateDemand()).toEqual(generateDemand());
    expect(generateDemand(1)).not.toEqual(generateDemand(2));
    expect(y).toHaveLength(SERIES_LENGTH);
    expect(y.every((v) => Number.isInteger(v) && v > 0)).toBe(true);
    expect(monthLabel(0)).toBe('2020-12');
    expect(monthLabel(SERIES_LENGTH - 1)).toBe('2026-11');
  });
  it('diciembre vende más que febrero en promedio', () => {
    const avg = (cal: number) => {
      const v = y.filter((_, i) => (11 + i) % 12 === cal);
      return v.reduce((s, x) => s + x, 0) / v.length;
    };
    expect(avg(11)).toBeGreaterThan(avg(1) * 1.2);
  });
});

describe('modelos', () => {
  it('naive estacional reproduce una serie periódica y su σ es 0', () => {
    const per = Array.from({ length: 36 }, (_, i) => [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120][i % 12]!);
    const f = seasonalNaive(per, 12);
    expect(f.point).toEqual(per.slice(0, 12));
    expect(f.hi95).toEqual(f.point);
  });
  it('Holt-Winters acierta una serie exacta de tendencia + estacionalidad', () => {
    const S = [5, -3, 8, 0, -6, 2, 9, -4, 1, 7, -8, -11];
    const exact = Array.from({ length: 48 }, (_, i) => 100 + 2 * i + S[i % 12]!);
    const f = holtWinters(exact, 12, 12, { alpha: 0.3, beta: 0.01, gamma: 0.15 });
    f.point.forEach((p, h) => expect(p).toBeCloseTo(100 + 2 * (48 + h) + S[(48 + h) % 12]!, 6));
  });
  it('los intervalos están anidados y no son negativos', () => {
    for (const f of [seasonalNaive(y, 12), holtWinters(y, 12)]) {
      for (let h = 0; h < 12; h++) {
        expect(f.lo95[h]!).toBeLessThanOrEqual(f.lo80[h]!);
        expect(f.lo80[h]!).toBeLessThanOrEqual(f.point[h]!);
        expect(f.point[h]!).toBeLessThanOrEqual(f.hi80[h]!);
        expect(f.hi80[h]!).toBeLessThanOrEqual(f.hi95[h]!);
        expect(f.lo95[h]!).toBeGreaterThanOrEqual(0);
      }
    }
  });
  it('el intervalo se ensancha con el horizonte (Holt-Winters)', () => {
    const f = holtWinters(y, 12);
    expect(f.hi80[11]! - f.lo80[11]!).toBeGreaterThan(f.hi80[0]! - f.lo80[0]!);
  });
  it('la rejilla respeta β < α y γ < 1 − α', () => {
    const p = fitHoltWinters(y);
    expect(p.beta).toBeLessThan(p.alpha);
    expect(p.gamma).toBeLessThan(1 - p.alpha);
  });
});

describe('backtesting', () => {
  const opt = { horizon: 6, windows: 6, origin: 60 };
  it('es determinista', () => {
    expect(JSON.stringify(backtest(y, 'hw', opt))).toBe(JSON.stringify(backtest(y, 'hw', opt)));
  });
  it('arma el número de ventanas pedido, con orígenes consecutivos y entrenando solo con el pasado', () => {
    const r = backtest(y, 'snaive', opt);
    expect(r.folds.map((f) => f.origin)).toEqual([55, 56, 57, 58, 59, 60]);
    expect(r.metrics.points).toBe(36);
    for (const f of r.folds) expect(f.actual).toEqual(y.slice(f.origin, f.origin + 6));
  });
  it('la cobertura y el WAPE salen en rangos válidos para todos los modelos y horizontes', () => {
    for (const model of ['snaive', 'hw'] as const)
      for (const horizon of [1, 6, 12]) {
        const { min, max } = originRange(y.length, horizon, 8);
        for (const origin of [min, Math.round((min + max) / 2), max]) {
          const m = backtest(y, model, { horizon, windows: 8, origin }).metrics;
          expect(m.cov80).toBeGreaterThanOrEqual(0);
          expect(m.cov80).toBeLessThanOrEqual(1);
          expect(m.cov95).toBeGreaterThanOrEqual(m.cov80 - 1e-12);
          expect(m.cov95).toBeLessThanOrEqual(1);
          expect(m.wape).toBeGreaterThan(0);
        }
      }
  });
  it('rechaza un origen que no deja meses reales para comparar', () => {
    expect(() => backtest(y, 'hw', { horizon: 12, windows: 3, origin: 70 })).toThrow(RangeError);
    expect(() => backtest(y, 'hw', { horizon: 3, windows: 12, origin: 20 })).toThrow(RangeError);
  });
  it('Holt-Winters le gana al naive estacional en esta serie con tendencia', () => {
    const lab = runLab(y, 'hw', { horizon: 6, windows: 12, origin: 60 });
    expect(lab.gain).toBeGreaterThan(0);
    expect(runLab(y, 'snaive', { horizon: 6, windows: 12, origin: 60 }).gain).toBe(0);
  });
});
