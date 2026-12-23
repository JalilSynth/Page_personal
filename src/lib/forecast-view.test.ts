import { describe, expect, it } from 'vitest';
import { closedGeom, fcLayout, geomOf, lerpGeom, type FcState } from './forecast-view';
import { generateDemand, runLab } from './forecast';

const y = generateDemand();
const s: FcState = { model: 'hw', level: 80, method: 'conformal', horizon: 6, windows: 6, origin: 60 };
const g = geomOf(runLab(y, s.model, s), s);

describe('geometría de la gráfica', () => {
  it('la interpolación empieza en un estado y termina exacta en el otro', () => {
    const from = closedGeom(g);
    expect(from.hi95).toEqual(from.lo95);
    expect(lerpGeom(from, g, 0)).toEqual(from);
    lerpGeom(from, g, 1).hi95.forEach((v, i) => expect(v).toBeCloseTo(g.hi95[i]!, 6));
  });
  it('al alargar el horizonte toma el largo nuevo', () => {
    const s12 = { ...s, horizon: 12 };
    const g12 = geomOf(runLab(y, 'hw', s12), s12);
    expect(lerpGeom(g, g12, 0.5).point).toHaveLength(12);
  });
  it.each([320, 390, 1280, 2200])('a %i px, de píxel a mes y de vuelta', (w) => {
    const K = fcLayout(w, y.length);
    for (const i of [K.start, 40, y.length - 1]) expect(K.at(K.x(i))).toBeCloseTo(i, 6);
    expect(K.x(y.length - 1)).toBeLessThan(w);
  });
});
