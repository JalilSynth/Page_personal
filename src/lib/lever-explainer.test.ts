import { describe, expect, it } from 'vitest';
import { TRUE_EFFECT, allEstimates, makeWorld, solve } from './lever-explainer';

describe('lever-explainer', () => {
  it('solve resuelve un sistema 2×2', () => {
    const x = solve([[2, 1], [1, 3]], [3, 5]);
    expect(x[0]).toBeCloseTo(0.8, 10);
    expect(x[1]).toBeCloseTo(1.4, 10);
  });
  const e = allEstimates(makeWorld());
  it('controlar solo por el confusor recupera el efecto real (±0.05)', () => {
    expect(Math.abs(e.C! - TRUE_EFFECT)).toBeLessThan(0.05);
  });
  it('sin controles sale sesgado hacia arriba por el confusor', () => {
    expect(e.none! - TRUE_EFFECT).toBeGreaterThan(0.3);
  });
  it('controlar por el mediador corta parte del efecto', () => {
    expect(e.CM!).toBeLessThan(0.35);
  });
  it('controlar por todo queda peor que controlar solo por el confusor', () => {
    expect(Math.abs(e.CMK! - TRUE_EFFECT)).toBeGreaterThan(Math.abs(e.C! - TRUE_EFFECT) + 0.2);
  });
  it('es determinista (misma semilla, misma cifra)', () => {
    expect(allEstimates(makeWorld())).toEqual(e);
  });
});
