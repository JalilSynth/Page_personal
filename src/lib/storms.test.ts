import { describe, expect, it } from 'vitest';
import { createStorms, STORM } from './storms';
import { rng } from './sky';

/** Recorre `secs` segundos a 60 fps y junta los inicios de cada evento. */
function run(seed: number, secs: number) {
  const s = createStorms(rng(seed));
  const flares: number[] = [], cmes: number[] = [];
  let maxLoops = 0, minLoops = Infinity, prevCme = 0, prevId = 0;
  for (let t = 0; t < secs; t += 1 / 60) {
    const st = s.update(t);
    if (st.flareId !== prevId) flares.push(t);
    prevId = st.flareId;
    if (st.cme[3] && !prevCme) cmes.push(t);
    prevCme = st.cme[3]!;
    let live = 0;
    for (let i = 0; i < STORM.loops; i++) if (st.loops[i * 4 + 1]! >= 0) live++;
    if (t > 1) { maxLoops = Math.max(maxLoops, live); minLoops = Math.min(minLoops, live); }
  }
  return { flares, cmes, maxLoops, minLoops };
}

describe('tormentas solares', () => {
  for (const seed of [1, 7, 20261211]) {
    const r = run(seed, 600);
    it(`semilla ${seed}: fulguraciones cada 6–15 s (más el corrimiento por una CME)`, () => {
      expect(r.flares[0]).toBeLessThan(STORM.flareFirst[1] + STORM.cmeDur);
      for (let i = 1; i < r.flares.length; i++) {
        const gap = r.flares[i]! - r.flares[i - 1]!;
        expect(gap).toBeGreaterThanOrEqual(STORM.flareDur + STORM.flareEvery[0] - 0.05);
        expect(gap).toBeLessThanOrEqual(STORM.flareDur + STORM.flareEvery[1] + STORM.cmeDur + STORM.minGap + 0.1);
      }
    });
    it(`semilla ${seed}: una CME cada 20–40 s, la primera pronto`, () => {
      expect(r.cmes[0]).toBeGreaterThanOrEqual(STORM.cmeFirst[0] - 0.05);
      expect(r.cmes[0]).toBeLessThanOrEqual(STORM.cmeFirst[1] + 0.05);
      for (let i = 1; i < r.cmes.length; i++) {
        const gap = r.cmes[i]! - r.cmes[i - 1]!;
        expect(gap).toBeGreaterThanOrEqual(STORM.cmeDur + STORM.cmeEvery[0] - 0.05);
        expect(gap).toBeLessThanOrEqual(STORM.cmeDur + STORM.cmeEvery[1] + 0.05);
      }
    });
    it(`semilla ${seed}: nunca todo a la vez (fulguración lejos del arranque de una CME)`, () => {
      for (const f of r.flares) for (const c of r.cmes) {
        const d = f - c;
        expect(d <= -STORM.minGap + 0.05 || d >= STORM.minGap - 0.05).toBe(true);
      }
    });
    it(`semilla ${seed}: varios arcos vivos a la vez`, () => {
      expect(r.maxLoops).toBeGreaterThanOrEqual(3);
      expect(r.minLoops).toBeGreaterThanOrEqual(1);
    });
  }

  it('reloj quieto (reduced-motion): el estado no cambia y ya trae arcos', () => {
    const s = createStorms(rng(3));
    const a = Array.from(s.update(12).loops);
    const b = Array.from(s.update(12).loops);
    expect(b).toEqual(a);
    expect(a.filter((_, i) => i % 4 === 1 && a[i]! >= 0).length).toBeGreaterThanOrEqual(2);
  });

  it('determinista con la misma semilla', () => {
    expect(run(42, 120)).toEqual(run(42, 120));
  });

  describe('clic en el Sol', () => {
    const at = (secs: number, seed = 5) => {
      const s = createStorms(rng(seed));
      for (let t = 0; t <= secs; t += 1 / 60) s.update(t);
      return s;
    };
    it('fulguración inmediata en el centro, sin CME', () => {
      const s = at(3);
      const id = s.state.flareId;
      expect(s.trigger(3.01, 1, 0.9)).toBe(true);
      expect(s.state.flareId).toBe(id + 1);
      const st = s.update(3.2);
      expect(st.flare).toBeGreaterThan(0.5);
      expect(st.glow).toBeGreaterThan(1.4);
    });
    it('en el limbo sale una CME en esa dirección y brota un arco ahí', () => {
      const s = at(3);
      expect(s.trigger(3.01, 2.2, 0.2)).toBe(true);
      const st = s.update(3.5);
      expect(st.cme[3]).toBe(1);
      expect(st.cme[0]).toBeCloseTo(2.2, 5);
      const angles = Array.from({ length: STORM.loops }, (_, i) => st.loops[i * 4]!);
      expect(angles.some((a) => Math.abs(a - 2.2) < 0.2)).toBe(true);
    });
    it('cooldown: un segundo clic antes de 1.5 s no hace nada', () => {
      const s = at(3);
      expect(s.trigger(3.0, 0, 0.9)).toBe(true);
      const id = s.state.flareId;
      expect(s.trigger(4.0, 0, 0.9)).toBe(false);
      expect(s.state.flareId).toBe(id);
      expect(s.trigger(4.6, 0, 0.9)).toBe(true);
    });
    it('los eventos aleatorios no se amontonan con la reacción', () => {
      for (const seed of [1, 2, 3, 4, 5, 6]) {
        const s = createStorms(rng(seed));
        let prev = 0, prevCme = 0;
        const starts: number[] = [], cmes: number[] = [];
        for (let t = 0; t < 120; t += 1 / 60) {
          if (Math.abs(t - 30) < 1 / 120) s.trigger(t, 1, 0.9);
          const st = s.update(t);
          if (st.flareId !== prev) starts.push(t);
          prev = st.flareId;
          if (st.cme[3] && !prevCme) cmes.push(t);
          prevCme = st.cme[3]!;
        }
        const after = starts.filter((t) => t > 30.01 && t < 30 + STORM.flareDur + STORM.calm - 0.05);
        expect(after, `semilla ${seed}`).toEqual([]);
        expect(cmes.filter((t) => t > 30 && t < 30 + STORM.calm - 0.05), `semilla ${seed}`).toEqual([]);
      }
    });
  });
});
