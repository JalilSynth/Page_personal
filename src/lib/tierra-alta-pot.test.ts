import { describe, expect, it } from 'vitest';
import { OUTER, PROFILE_LENGTH, VASE, dragToAngle, heroProgress, keyStep, potProfile, potSilhouette, profileHeight, radiusAt, riseAt, slipAt, smoothstep, spinAt, toDegrees } from './tierra-alta-pot';

describe('tierra-alta-pot: perfil del torno', () => {
  it('misma cantidad de puntos para cualquier t, y cierra en el eje', () => {
    for (const t of [0, 0.3, 0.5, 1]) {
      const pts = potProfile(t);
      expect(pts).toHaveLength(PROFILE_LENGTH);
      expect(pts[0]).toEqual({ x: 0, y: 0 });
      expect(pts.at(-1)!.x).toBe(0);
      expect(pts.every((p) => p.x >= 0 && p.y >= 0 && Number.isFinite(p.x) && Number.isFinite(p.y))).toBe(true);
    }
  });
  it('el barro sube: el jarrón es más alto que el bulto y la altura crece con t', () => {
    const hs = [0, 0.25, 0.5, 0.75, 1].map((t) => profileHeight(potProfile(t)));
    for (let i = 1; i < hs.length; i++) expect(hs[i]!).toBeGreaterThan(hs[i - 1]!);
    expect(hs[4]).toBeCloseTo(VASE.h, 6);
  });
  it('t fuera de rango se recorta', () => {
    expect(potProfile(-1)).toEqual(potProfile(0));
    expect(potProfile(2)).toEqual(potProfile(1));
  });
  it('pared exterior ascendente y pared interior dentro de la exterior', () => {
    const pts = potProfile(1);
    const outer = pts.slice(1, OUTER + 1);
    for (let i = 1; i < outer.length; i++) expect(outer[i]!.y).toBeGreaterThan(outer[i - 1]!.y);
    const inner = pts.slice(OUTER + 1, -1);
    for (let i = 1; i < inner.length; i++) expect(inner[i]!.y).toBeLessThan(inner[i - 1]!.y);
    // El labio interior queda dentro del exterior (hay grosor de pared).
    expect(inner[0]!.x).toBeLessThan(outer.at(-1)!.x);
  });
  it('el jarrón tiene panza y cuello: el radio máximo está abajo y el mínimo cerca del labio', () => {
    const outer = potProfile(1).slice(1, OUTER + 1);
    const rs = outer.map((p) => p.x);
    const iMax = rs.indexOf(Math.max(...rs));
    const iMin = rs.indexOf(Math.min(...rs.slice(Math.floor(rs.length / 2))));
    expect(iMax).toBeLessThan(rs.length / 2);
    expect(iMin).toBeGreaterThan(rs.length * 0.6);
  });
  it('Catmull-Rom pasa por los nudos', () => {
    const k = [0.2, 0.5, 0.4, 0.3];
    expect(radiusAt(k, 0)).toBeCloseTo(0.2, 9);
    expect(radiusAt(k, 1 / 3)).toBeCloseTo(0.5, 9);
    expect(radiusAt(k, 1)).toBeCloseTo(0.3, 9);
  });
});

describe('tierra-alta-pot: silueta SVG', () => {
  it('trayecto cerrado y simétrico respecto a cx', () => {
    const d = potSilhouette(potProfile(1), 260, 330, 100);
    expect(d.startsWith('M')).toBe(true);
    expect(d.endsWith('Z')).toBe(true);
    const nums = d.replace(/[MZ]/g, '').split('L').map((s) => s.split(' ').map(Number));
    expect(nums).toHaveLength(OUTER * 2);
    const [x0, y0] = nums[0]!;
    const [xl, yl] = nums.at(-1)!;
    expect(x0! - 260).toBeCloseTo(260 - xl!, 1);
    expect(y0).toBe(yl);
  });
});

describe('tierra-alta-pot: scroll, giro y teclado', () => {
  it('heroProgress recorta a [0, 1] y tolera medidas inválidas', () => {
    expect(heroProgress(0, 800)).toBe(0);
    expect(heroProgress(320, 800)).toBeCloseTo(0.5, 9);
    expect(heroProgress(5000, 800)).toBe(1);
    expect(heroProgress(-50, 800)).toBe(0);
    expect(heroProgress(100, 0)).toBe(0);
    expect(heroProgress(100, Number.NaN)).toBe(0);
  });
  it('riseAt arranca en 0.3 y llega a 1; spinAt crece con p', () => {
    expect(riseAt(0)).toBeCloseTo(0.3, 9);
    expect(riseAt(0.85)).toBeCloseTo(1, 9);
    expect(riseAt(1)).toBe(1);
    expect(spinAt(0)).toBe(0);
    expect(spinAt(1)).toBeCloseTo(Math.PI * 2.5, 9);
    expect(spinAt(0.6)).toBeGreaterThan(spinAt(0.3));
  });
  it('smoothstep es monótona y recortada', () => {
    expect(smoothstep(0, 1, -1)).toBe(0);
    expect(smoothstep(0, 1, 0.5)).toBeCloseTo(0.5, 9);
    expect(smoothstep(0, 1, 2)).toBe(1);
  });
  it('grados normalizados, arrastre y paso de teclado', () => {
    expect(toDegrees(0)).toBe(0);
    expect(toDegrees(Math.PI)).toBe(180);
    expect(toDegrees(-Math.PI / 2)).toBe(270);
    expect(toDegrees(Math.PI * 4 + 0.001)).toBe(0);
    expect(dragToAngle(200, 400)).toBeCloseTo(Math.PI, 9);
    expect(dragToAngle(10, 0)).toBe(0);
    expect(keyStep('ArrowRight')).toBeCloseTo(Math.PI / 12, 9);
    expect(keyStep('ArrowLeft', true)).toBeCloseTo(-Math.PI / 4, 9);
    expect(keyStep('Enter')).toBe(0);
  });
  it('slipAt: bandas de engobe, puntos que rompen la simetría y barro liso en el resto', () => {
    expect(slipAt(0.3, 0)).toBeCloseTo(1, 6);
    expect(slipAt(0.9, 1)).toBe(0);
    const cell = (Math.PI * 2) / 12;
    expect(slipAt(0.5, cell / 2)).toBeCloseTo(1, 6);
    expect(slipAt(0.5, 0)).toBe(0);
  });
});
