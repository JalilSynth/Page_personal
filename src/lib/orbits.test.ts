import { describe, expect, it } from 'vitest';
import { DAY_SECONDS, PLANETS, frameElongation, longitude, orbitAngle, phaseAngle, spinAngle, yearSeconds, daySeconds } from './orbits';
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

  it('con la cámara en la longitud del planeta, θ = 0 (punto más cercano)', () => {
    const j = get('jupiter');
    const th = orbitAngle(j, 9830, longitude(j, 9830));
    expect(Math.cos(th)).toBeCloseTo(1, 12);
  });

  it('fase de Júpiter: ε = 39° desde el cinturón da α ≈ 26° (~5 % de sombra)', () => {
    const a = phaseAngle((39 * Math.PI) / 180, 10.4, 14.9);
    expect((a * 180) / Math.PI).toBeCloseTo(26, 0);
    expect((1 - Math.cos(a)) / 2).toBeCloseTo(0.05, 2);
  });

  it('encuadre: tope 90 % de la elongación visible y un radio de margen con la placa', () => {
    // Júpiter avanza 100 px a la izquierda por radián desde x = 1000; visible hasta x = 0 (e = 10).
    const probe = (e: number) => ({ eps: e, inside: 1000 - 100 * e >= 0, x: 1000 - 100 * e, y: 100, r: 20 });
    expect(frameElongation(probe, null, 20)).toBeCloseTo(9, 1);
    // Placa con borde derecho en x = 500: el centro debe quedar en x ≥ 540 (e ≤ 4.6).
    const e = frameElongation(probe, { x: 0, y: 0, w: 500, h: 400 }, 20);
    expect(e).toBeLessThanOrEqual(4.6);
    expect(e).toBeGreaterThan(4.59);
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
    const mean = screenMean(SKY_EVENTS.find((e) => e.id === 'comet')!.realMinutes);
    const T = mean * 2000;
    let comets = 0;
    for (let t = 0; t < T; t += 2) comets += s.tick(2).filter((e) => e === 'comet').length;
    expect(comets / (T / mean)).toBeGreaterThan(0.9);
    expect(comets / (T / mean)).toBeLessThan(1.1);
  });

  it('sin meteoros, bólidos ni satélites: desde 2.7 UA no existen', () => {
    expect(SKY_EVENTS.map((e) => e.id).sort()).toEqual(['comet', 'nova', 'supernova']);
  });

  it('misma semilla, mismos sucesos', () => {
    const a = new SkyScheduler(3), b = new SkyScheduler(3);
    for (let i = 0; i < 2000; i++) expect(a.tick(0.25)).toEqual(b.tick(0.25));
  });
});
