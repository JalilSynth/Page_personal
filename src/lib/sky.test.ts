import { describe, expect, it } from 'vitest';
import { AU, daysSinceJ2000, meanLongitude } from './sky';
import { PLANETS, longitude } from './orbits';
import { RADII, POSTER_PLANETS } from './poster';
import { placeLabels, labelWidth, type LabelIn } from './labels';

const ids = PLANETS.map((p) => p.id);
const wrap = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;

describe('longitudes medias de los 8 planetas', () => {
  it('sky.ts, poster.ts y orbits.ts cubren los mismos 8 planetas con el mismo semieje', () => {
    expect(ids).toHaveLength(8);
    expect(Object.keys(AU).sort()).toEqual([...ids].sort());
    expect([...POSTER_PLANETS].sort()).toEqual([...ids].sort());
    for (const p of PLANETS) {
      expect(AU[p.id]).toBeCloseTo(p.a, 3);
      expect(RADII[p.id]).toBeCloseTo(p.R, 3);
    }
  });

  it('en J2000.0 cada una vale su L0 de Standish', () => {
    const j2000 = new Date(Date.UTC(2000, 0, 1, 12));
    expect(daysSinceJ2000(j2000)).toBe(0);
    for (const p of PLANETS) expect(Math.abs(wrap(meanLongitude(p.id, j2000) - p.L0))).toBeLessThan(0.02);
  });

  it('Standish (sky.ts) y L0 + 360·d/P (orbits.ts, la escena) coinciden en < 0.6° entre 1990 y 2050', () => {
    for (let y = 1990; y <= 2050; y += 5) {
      const date = new Date(Date.UTC(y, 6, 1));
      const d = daysSinceJ2000(date);
      for (const p of PLANETS) {
        const L = meanLongitude(p.id, date);
        expect(L).toBeGreaterThanOrEqual(0);
        expect(L).toBeLessThan(360);
        expect(Math.abs(wrap(L - longitude(p, d)))).toBeLessThan(0.6);
      }
    }
  });

  it('los exteriores avanzan a su ritmo: Saturno ~12.2°/año, Urano ~4.3°/año, Neptuno ~2.2°/año', () => {
    const a = new Date(Date.UTC(2026, 0, 1)), b = new Date(Date.UTC(2027, 0, 1));
    const step = (id: string) => wrap(meanLongitude(id, b) - meanLongitude(id, a));
    expect(step('saturn')).toBeCloseTo(12.22, 1);
    expect(step('uranus')).toBeCloseTo(4.28, 1);
    expect(step('neptune')).toBeCloseTo(2.18, 1);
  });
});

describe('acomodo de etiquetas', () => {
  const box = { x: 0, y: 0, w: 390, h: 700 };
  const label = (id: string, x: number, y: number): LabelIn => ({ id, x, y, r: 5, w: labelWidth(id.toUpperCase(), 11), h: 14 });
  const inter = (a: { x: number; y: number; w: number; h: number }, b: typeof a) =>
    a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

  it('planetas interiores apiñados junto al Sol: ninguna etiqueta se encima ni toca el Sol, y todas caben', () => {
    const sun = { x: 180, y: 330, w: 40, h: 40 };
    const items = [label('neptune', 40, 420), label('uranus', 330, 250), label('saturn', 90, 300), label('jupiter', 250, 380),
      label('mars', 214, 342), label('earth', 186, 362), label('venus', 216, 330), label('mercury', 194, 316)];
    const out = placeLabels(items, box, [sun]);
    const boxes = out.map((o, i) => ({ x: o.x, y: o.y, w: items[i]!.w, h: items[i]!.h }));
    boxes.forEach((b, i) => {
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.y).toBeGreaterThanOrEqual(0);
      expect(b.x + b.w).toBeLessThanOrEqual(box.w);
      expect(b.y + b.h).toBeLessThanOrEqual(box.h);
      expect(inter(b, sun)).toBe(false);
      boxes.forEach((c, j) => { if (j !== i) expect(inter(b, c)).toBe(false); });
    });
    // las que se apartan del marcador llevan línea guía
    expect(out.some((o) => o.lead)).toBe(true);
  });

  it('con el candidato anterior todavía libre, la etiqueta no se mueve de lado', () => {
    const items = [label('jupiter', 100, 100)];
    const a = placeLabels(items, box);
    const b = placeLabels([{ ...items[0]!, x: 102 }], box, [], { jupiter: a[0]!.k });
    expect(b[0]!.k).toBe(a[0]!.k);
  });
});
