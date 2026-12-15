import { describe, expect, it } from 'vitest';
import { BASE_STEP, DAY_STEPS, clampStep, isMax, isMin, speedFactor } from './time-scale';

describe('time-scale', () => {
  it('la base es 1 día terrestre = 10 s (factor 1)', () => {
    expect(DAY_STEPS[BASE_STEP]).toBe(10);
    expect(speedFactor(BASE_STEP)).toBe(1);
  });
  it('mínimo ×0.1 (1 día = 100 s) y máximo ×20 (1 día = 0.5 s)', () => {
    expect(speedFactor(0)).toBeCloseTo(0.1);
    expect(speedFactor(DAY_STEPS.length - 1)).toBe(20);
    expect(isMin(0) && isMax(DAY_STEPS.length - 1)).toBe(true);
  });
  it('los pasos van de lento a rápido y se acotan', () => {
    for (let i = 1; i < DAY_STEPS.length; i++) expect(speedFactor(i)).toBeGreaterThan(speedFactor(i - 1));
    expect(clampStep(-3)).toBe(0);
    expect(clampStep(99)).toBe(DAY_STEPS.length - 1);
  });
});
