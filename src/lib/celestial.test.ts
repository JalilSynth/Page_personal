import { describe, expect, it } from 'vitest';
import {
  BRIGHT_STARS,
  OBLIQUITY_DEG,
  eclipticToScene,
  equatorialToEcliptic,
  equatorialToScene,
  mul,
  matMul,
  spherical,
  starDirection,
  toEcliptic,
  transpose,
  unit,
  type Mat3,
} from './celestial';
import { PLANETS, orbitAngle } from './orbits';

const det = (m: Mat3) =>
  m[0] * (m[4] * m[8] - m[5] * m[7]) - m[1] * (m[3] * m[8] - m[5] * m[6]) + m[2] * (m[3] * m[7] - m[4] * m[6]);

const expectRotation = (m: Mat3) => {
  const i = matMul(m, transpose(m));
  [1, 0, 0, 0, 1, 0, 0, 0, 1].forEach((v, k) => expect(i[k]).toBeCloseTo(v, 12));
  expect(det(m)).toBeCloseTo(1, 12);
};

/** Diferencia angular en grados, con vuelta en 360. */
const dLon = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

describe('rotación ecuatorial → eclíptica', () => {
  it('la oblicuidad es la de J2000 (IAU 2006)', () => {
    expect(OBLIQUITY_DEG).toBeCloseTo(23.4392794, 6);
  });

  it('las matrices son rotaciones propias (ortonormales, det = +1)', () => {
    expectRotation(equatorialToEcliptic());
    for (const lon of [0, 37, 90, 181.5, 300]) {
      expectRotation(eclipticToScene(lon));
      expectRotation(equatorialToScene(lon));
    }
  });

  it('el polo norte de la eclíptica (18h, +66.56°) queda en β = +90°', () => {
    const [, b] = toEcliptic(270, 90 - OBLIQUITY_DEG);
    expect(b).toBeCloseTo(90, 9);
  });

  it('el punto vernal y el solsticio de junio caen sobre la eclíptica', () => {
    const [l0, b0] = toEcliptic(0, 0);
    expect(l0).toBeCloseTo(0, 9);
    expect(b0).toBeCloseTo(0, 9);
    const [l1, b1] = toEcliptic(90, OBLIQUITY_DEG);
    expect(l1).toBeCloseTo(90, 9);
    expect(b1).toBeCloseTo(0, 9);
  });

  // Coordenadas eclípticas J2000 de referencia (catálogos estándar), tolerancia 0.1°.
  it.each([
    ['Régulo', 152.0929, 11.9672, 149.83, 0.46],
    ['Espiga', 201.2983, -11.1613, 203.84, -2.05],
    ['Sirio', 101.2872, -16.7161, 104.08, -39.61],
    ['Centro galáctico (Sgr A*)', 266.4168, -29.0078, 266.85, -5.61],
  ])('%s', (_n, ra, dec, lam, beta) => {
    const [l, b] = toEcliptic(ra, dec);
    expect(dLon(l, lam)).toBeLessThan(0.1);
    expect(Math.abs(b - beta)).toBeLessThan(0.1);
  });

  it('Polaris queda a β ≈ +66.1° (23.4° del polo de la eclíptica, como el polo celeste)', () => {
    const [, b] = toEcliptic(37.9546, 89.2641);
    expect(Math.abs(b - 66.1)).toBeLessThan(0.1);
  });
});

describe('eclíptica → escena', () => {
  it('el polo norte de la eclíptica es −Y (la cámara mira desde el sur)', () => {
    const v = mul(eclipticToScene(123), [0, 0, 1]);
    expect(v[0]).toBeCloseTo(0, 12);
    expect(v[1]).toBeCloseTo(-1, 12);
    expect(v[2]).toBeCloseTo(0, 12);
  });

  it('una estrella en la eclíptica y un planeta con la misma longitud tienen el mismo azimut, para cualquier camLon', () => {
    const jup = PLANETS.find((p) => p.id === 'jupiter')!;
    for (const camLon of [0, 47.3, 190, 333.3]) {
      for (const day of [0, 1234.5, 9000]) {
        const lam = jup.L0 + (360 * day) / jup.P;
        const th = orbitAngle(jup, day, camLon);
        const v = mul(eclipticToScene(camLon), unit(lam, 0));
        expect(v[0]).toBeCloseTo(Math.sin(th), 10);
        expect(v[1]).toBeCloseTo(0, 10);
        expect(v[2]).toBeCloseTo(Math.cos(th), 10);
      }
    }
  });

  it('cambiar camLon solo gira el cielo alrededor del eje Y', () => {
    const a = starDirection(101.2872, -16.7161, 10);
    const b = starDirection(101.2872, -16.7161, 70);
    expect(a[1]).toBeCloseTo(b[1], 12);
    const az = (v: number[]) => (Math.atan2(v[0]!, v[2]!) * 180) / Math.PI;
    expect(dLon(az(b), az(a) + 60)).toBeLessThan(1e-9);
  });

  it('spherical invierte a unit', () => {
    const [l, b] = spherical(unit(250.5, -33.25));
    expect(l).toBeCloseTo(250.5, 10);
    expect(b).toBeCloseTo(-33.25, 10);
  });

  it('la lista de estrellas para las novas está en rango y ordenada por brillo', () => {
    for (const s of BRIGHT_STARS) {
      expect(s.ra).toBeGreaterThanOrEqual(0);
      expect(s.ra).toBeLessThan(360);
      expect(Math.abs(s.dec)).toBeLessThanOrEqual(90);
    }
    const mags = BRIGHT_STARS.map((s) => s.mag);
    expect([...mags].sort((x, y) => x - y)).toEqual(mags);
  });
});
