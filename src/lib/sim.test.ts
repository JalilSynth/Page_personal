import { describe, expect, it } from 'vitest';
import {
  DEFAULTS,
  Stepper,
  angularMomentum,
  createBodies,
  energy,
  rotEnergy,
  step,
  type Body,
  type Vec2,
} from './sim';

const SECONDS = 20;
const STEPS = Math.round(SECONDS / DEFAULTS.dt);
const rel = (a: number, b: number) => Math.abs(a - b) / Math.abs(b);
const clone = (bs: Body[]) => structuredClone(bs);

describe('traslación (Newton + Plummer, Verlet)', () => {
  it('conserva la energía mecánica con el cursor fijo durante 20 s', () => {
    const cursor: Vec2 = { x: 0.5, y: -0.3 };
    const bodies = createBodies(7);
    const e0 = bodies.map((b) => energy(b, cursor, DEFAULTS));
    for (let i = 0; i < STEPS; i++) step(bodies, cursor, DEFAULTS, { free: true });
    bodies.forEach((b, i) => expect(rel(energy(b, cursor, DEFAULTS), e0[i]!)).toBeLessThan(1e-4));
  });

  it('sin cursor el movimiento es rectilíneo uniforme', () => {
    const bodies = createBodies(4);
    const start = clone(bodies);
    for (let i = 0; i < STEPS; i++) step(bodies, null, DEFAULTS, { free: true });
    bodies.forEach((b, i) => {
      expect(b.v).toEqual(start[i]!.v);
      expect(b.r.x).toBeCloseTo(start[i]!.r.x + start[i]!.v.x * SECONDS, 9);
      expect(b.r.y).toBeCloseTo(start[i]!.r.y + start[i]!.v.y * SECONDS, 9);
    });
  });

  it('respeta el tope de rapidez y reingresa por su carril', () => {
    const b = createBodies(1)[0]!;
    b.r = { x: 0.01, y: 0 };
    const cursor: Vec2 = { x: 0, y: 0 };
    for (let i = 0; i < STEPS; i++) {
      step([b], cursor, DEFAULTS);
      expect(Math.hypot(b.v.x, b.v.y)).toBeLessThanOrEqual(DEFAULTS.vmax + 1e-9);
      expect(Math.abs(b.r.y)).toBeLessThanOrEqual(DEFAULTS.height / 2 + 1 + 1e-9);
    }
  });
});

describe('rotación libre (Euler, punto medio)', () => {
  it('conserva |L| y la energía de rotación durante 20 s', () => {
    const bodies = createBodies(7);
    const L0 = bodies.map(angularMomentum);
    const T0 = bodies.map(rotEnergy);
    for (let i = 0; i < STEPS; i++) step(bodies, { x: 1, y: 1 }, DEFAULTS, { free: true });
    bodies.forEach((b, i) => {
      expect(rel(angularMomentum(b), L0[i]!)).toBeLessThan(1e-6);
      expect(rel(rotEnergy(b), T0[i]!)).toBeLessThan(1e-6);
      expect(Math.hypot(...b.q)).toBeCloseTo(1, 12);
    });
  });
});

describe('determinismo', () => {
  it('misma semilla, mismo estado', () => {
    const a = createBodies(7, 99);
    const b = createBodies(7, 99);
    expect(a).toEqual(b);
    for (let i = 0; i < 600; i++) {
      step(a, { x: 2, y: 0 }, DEFAULTS);
      step(b, { x: 2, y: 0 }, DEFAULTS);
    }
    expect(a).toEqual(b);
  });

  it('semillas distintas, estados distintos', () => {
    expect(createBodies(7, 1)).not.toEqual(createBodies(7, 2));
  });
});

describe('Stepper (acumulador de paso fijo)', () => {
  it('da tantos pasos como caben en el tiempo transcurrido', () => {
    const s = new Stepper(createBodies(2));
    expect(s.advance(1 / 60, null)).toBe(2);
    expect(s.advance(1 / 240, null)).toBe(0);
    expect(s.advance(1 / 240, null)).toBe(1);
  });

  it('no entra en espiral tras una pausa larga', () => {
    const s = new Stepper(createBodies(2));
    expect(s.advance(5, null)).toBe(8);
    expect(s.advance(0, null)).toBe(0);
  });
});
