import { describe, expect, it } from 'vitest';
import { PLANETS } from './orbits';
import { EXPOSURE_MAX, planetExposure } from './exposure';

describe('exposición de los planetas', () => {
  it('Tierra = 1; decrece hacia fuera como 1/√a; tope para los interiores', () => {
    expect(planetExposure(1)).toBe(1);
    expect(planetExposure(30.07)).toBeCloseTo(1 / Math.sqrt(30.07), 6);
    expect(planetExposure(0.387)).toBe(EXPOSURE_MAX);
  });
  it('el orden de brillo es el real: estrictamente decreciente de Venus a Neptuno', () => {
    const e = PLANETS.slice(1).map((p) => planetExposure(p.a));
    for (let i = 1; i < e.length; i++) expect(e[i]).toBeLessThan(e[i - 1]!);
  });
  it('Neptuno sigue visible (≥ 0.15 de la Tierra; con 1/a² sería 0.0011)', () => {
    expect(planetExposure(30.07)).toBeGreaterThanOrEqual(0.15);
  });
});
