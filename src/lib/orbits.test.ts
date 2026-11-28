import { describe, expect, it } from 'vitest';
import { DAY_SECONDS, PLANETS, orbitAngle, spinAngle, yearSeconds, daySeconds } from './orbits';
import { SKY_EVENTS, SkyScheduler, screenMean } from './skyEvents';

const get = (id: string) => PLANETS.find((p) => p.id === id)!;

describe('reloj del sistema solar (1 día terrestre = 10 s)', () => {
  it('la Tierra gira en ~10 s y su año dura 365.256 × 10 s', () => {
    expect(DAY_SECONDS).toBe(10);
    expect(yearSeconds(get('earth'))).toBeCloseTo(3652.56, 2);
    expect(daySeconds(get('earth'))).toBeCloseTo(9.97, 2);
  });

  it('una vuelta completa tras un período', () => {
    for (const p of PLANETS) {
      const d = orbitAngle(p, 0) - orbitAngle(p, p.P);
      expect(d).toBeCloseTo(2 * Math.PI, 9);
    }
  });

  it('todas las órbitas van en sentido horario (θ decrece)', () => {
    for (const p of PLANETS) expect(orbitAngle(p, 1)).toBeLessThan(orbitAngle(p, 0));
  });

  it('Venus y Urano giran al revés', () => {
    for (const p of PLANETS) {
      const sign = Math.sign(spinAngle(p, 1));
      expect(sign).toBe(p.id === 'venus' || p.id === 'uranus' ? 1 : -1);
    }
  });
});

describe('sucesos del cielo', () => {
  it('la media en pantalla respeta el orden de rareza real', () => {
    expect(screenMean(8)).toBeCloseTo(20, 6);
    const sorted = [...SKY_EVENTS].sort((a, b) => a.realMinutes - b.realMinutes);
    const means = sorted.map((e) => screenMean(e.realMinutes));
    for (let i = 1; i < means.length; i++) expect(means[i]!).toBeGreaterThan(means[i - 1]!);
  });

  it('la frecuencia simulada se acerca a 1/media (Poisson)', () => {
    const s = new SkyScheduler(7);
    let meteors = 0;
    const T = 21 * 2000;
    for (let t = 0; t < T; t += 0.5) meteors += s.tick(0.5).filter((e) => e === 'meteor').length;
    const mean = screenMean(SKY_EVENTS.find((e) => e.id === 'meteor')!.realMinutes);
    expect(meteors / (T / mean)).toBeGreaterThan(0.9);
    expect(meteors / (T / mean)).toBeLessThan(1.1);
  });

  it('misma semilla, mismos sucesos', () => {
    const a = new SkyScheduler(3), b = new SkyScheduler(3);
    for (let i = 0; i < 2000; i++) expect(a.tick(0.25)).toEqual(b.tick(0.25));
  });
});
