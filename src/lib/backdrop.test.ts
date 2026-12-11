import { describe, it, expect } from 'vitest';
import { layerStars, wrapCopies, tileOffset, skyOffset, createMeteors, staticMode, LAYERS, METEOR } from './backdrop';

describe('fondo: estrellas por capa', () => {
  it('es determinista y respeta la densidad', () => {
    const a = layerStars(1280, 800, 0);
    expect(a).toEqual(layerStars(1280, 800, 0));
    expect(a.length).toBe(Math.round(1280 * 800 * LAYERS[0].density));
    expect(layerStars(1280, 800, 2).length).toBeLessThan(a.length);
  });
  it('quedan dentro del mosaico y en sus rangos', () => {
    for (let l = 0; l < LAYERS.length; l++) {
      const L = LAYERS[l]!;
      for (const s of layerStars(390, 844, l)) {
        expect(s.x).toBeGreaterThanOrEqual(0); expect(s.x).toBeLessThan(390);
        expect(s.y).toBeGreaterThanOrEqual(0); expect(s.y).toBeLessThan(844);
        expect(s.r).toBeGreaterThanOrEqual(L.rMin); expect(s.r).toBeLessThanOrEqual(L.rMax);
        expect(s.a).toBeGreaterThanOrEqual(L.aMin); expect(s.a).toBeLessThanOrEqual(L.aMax);
      }
    }
  });
  it('sin tamaño o capa inválida no hay estrellas', () => {
    expect(layerStars(0, 800, 0)).toEqual([]);
    expect(layerStars(800, 800, 9)).toEqual([]);
  });
  it('las capas cercanas se mueven más', () => {
    expect(LAYERS[0].speed).toBeLessThan(LAYERS[1].speed);
    expect(LAYERS[1].speed).toBeLessThan(LAYERS[2].speed);
  });
});

describe('fondo: mosaico sin costura', () => {
  it('duplica solo lo que toca un borde', () => {
    expect(wrapCopies(400, 1, 800)).toEqual([400]);
    expect(wrapCopies(0.5, 1, 800)).toEqual([0.5, 800.5]);
    expect(wrapCopies(799.5, 1, 800)).toEqual([799.5, -0.5]);
  });
  it('la traslación cicla dentro de (-h, 0]', () => {
    expect(tileOffset(0, 0.1, 800)).toBe(0);
    expect(tileOffset(1000, 0.1, 800)).toBeCloseTo(-100);
    expect(tileOffset(9000, 0.1, 800)).toBeCloseTo(-100); // 900 mod 800
    expect(tileOffset(-50, 0.1, 800)).toBe(0);
    expect(tileOffset(500, 0.1, 0)).toBe(0);
    for (let y = 0; y < 50000; y += 777) {
      const o = tileOffset(y, 0.16, 844);
      expect(o).toBeLessThanOrEqual(0); expect(o).toBeGreaterThan(-844);
    }
  });
  it('el cielo recorre su margen a lo largo de la página y no más', () => {
    expect(skyOffset(0, 4000, 200)).toBeCloseTo(0);
    expect(skyOffset(2000, 4000, 200)).toBe(-100);
    expect(skyOffset(9999, 4000, 200)).toBe(-200);
    expect(skyOffset(100, 0, 200)).toBe(0);
  });
});

describe('fondo: estrellas fugaces', () => {
  it('son raras: la primera a los 8–15 s y luego cada 35–90 s', () => {
    const m = createMeteors(1);
    expect(m.due).toBeGreaterThanOrEqual(METEOR.first[0]);
    expect(m.due).toBeLessThanOrEqual(METEOR.first[1]);
    expect(m.poll(0)).toBeNull();
    let t = 0, n = 0, last = -Infinity;
    for (; t < 3600; t += 0.1) {
      const f = m.poll(t);
      if (f) {
        if (n > 0) expect(t - last).toBeGreaterThanOrEqual(METEOR.every[0] - 0.11);
        last = t; n++;
        expect(f.x).toBeGreaterThan(0); expect(f.x).toBeLessThan(1);
        expect(f.y).toBeGreaterThan(0); expect(f.y).toBeLessThan(0.5);
        expect(f.dur).toBeGreaterThanOrEqual(METEOR.dur[0]); expect(f.dur).toBeLessThanOrEqual(METEOR.dur[1]);
      }
    }
    // En una hora: entre 3600/90 y 3600/35, más o menos.
    expect(n).toBeGreaterThanOrEqual(38); expect(n).toBeLessThanOrEqual(104);
  });
});

describe('fondo: modo estático', () => {
  it('reduced-motion, ahorro de datos y equipos modestos no animan', () => {
    expect(staticMode({ reducedMotion: true })).toBe(true);
    expect(staticMode({ reducedMotion: false, saveData: true })).toBe(true);
    expect(staticMode({ reducedMotion: false, cores: 2 })).toBe(true);
    expect(staticMode({ reducedMotion: false, memory: 1 })).toBe(true);
    expect(staticMode({ reducedMotion: false, cores: 8, memory: 8 })).toBe(false);
    expect(staticMode({ reducedMotion: false })).toBe(false);
  });
});
