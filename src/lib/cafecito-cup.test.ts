import { describe, expect, it } from 'vitest';
import {
  CINNAMON, CROISSANT, CROISSANT_BOX, CROISSANT_POSE, CUP, FRAME_POINTS, LIQUID, PLATE, cameraAt, croissantPoint, croissantRadius, croissantWorld, grainFall, grainPos, grainStart, innerRadiusAt,
  liquidY, onPlateFloor, outerRadiusAt, pourAt, projectNdc, seg, smooth,
} from './cafecito-cup';

describe('cafecito-cup: taza', () => {
  it('perfil de tazón: del pie al labio el radio crece sin bajar', () => {
    expect(outerRadiusAt(CUP.z0)).toBeCloseTo(CUP.rFoot, 6);
    expect(outerRadiusAt(CUP.z1)).toBeCloseTo(CUP.rRim, 6);
    let prev = 0;
    for (let i = 0; i <= 50; i++) {
      const r = outerRadiusAt(CUP.z0 + ((CUP.z1 - CUP.z0) * i) / 50);
      expect(r).toBeGreaterThanOrEqual(prev);
      prev = r;
    }
    expect(outerRadiusAt(-5)).toBe(outerRadiusAt(CUP.z0));
  });
  it('el café cabe dentro de la pared y sube con el nivel, sin pasar del labio', () => {
    expect(liquidY(0)).toBe(LIQUID.low);
    expect(liquidY(1)).toBe(LIQUID.high);
    expect(liquidY(9)).toBe(LIQUID.high);
    expect(LIQUID.high).toBeLessThan(CUP.z1);
    expect(LIQUID.low).toBeGreaterThan(CUP.floor);
    for (const l of [0, 0.5, 1]) expect(innerRadiusAt(liquidY(l))).toBeCloseTo(outerRadiusAt(liquidY(l)) - CUP.wall, 9);
  });
});

describe('cafecito-cup: vertido', () => {
  it('p = 0: espresso solo (sin chorro ni leche); p = 1: corazón terminado y quieto, asa en su lugar', () => {
    const a = pourAt(0);
    expect([a.stream, a.foam, a.heart, a.flow, a.level]).toEqual([0, 0, 0, 0, 0]);
    const z = pourAt(1);
    expect([z.stream, z.flow, z.foam, z.heart, z.level, z.turn, z.dust]).toEqual([0, 0, 1, 1, 1, 0, 1]);
    expect(a.dust).toBe(0);
  });
  it('a media portada el chorro cae y la leche ya se abrió; leche y nivel nunca decrecen', () => {
    const m = pourAt(0.4);
    expect(m.stream).toBe(1);
    expect(m.foam).toBeGreaterThan(0.3);
    expect(m.heart).toBe(0);
    let foam = 0, level = 0, heart = 0;
    for (let i = 0; i <= 200; i++) {
      const s = pourAt(i / 200);
      expect(s.foam).toBeGreaterThanOrEqual(foam);
      expect(s.level).toBeGreaterThanOrEqual(level);
      expect(s.heart).toBeGreaterThanOrEqual(heart);
      expect(Math.hypot(...s.pour)).toBeLessThan(1); // el chorro siempre cae dentro de la taza
      ({ foam, level, heart } = s);
    }
  });
  it('el chorro adelgaza y cruza hacia el frente mientras se forma el corazón', () => {
    expect(pourAt(0.75).stream).toBeLessThan(pourAt(0.5).stream);
    expect(pourAt(0.8).pour[1]).toBeLessThan(pourAt(0.5).pour[1]);
    expect(pourAt(-3)).toEqual(pourAt(0));
    expect(pourAt(7)).toEqual(pourAt(1));
  });
  it('seg y smooth acotan a 0–1', () => {
    expect([seg(-1, 0, 1), seg(0.5, 0, 1), seg(3, 0, 1)]).toEqual([0, 0.5, 1]);
    expect([smooth(0), smooth(0.5), smooth(1), smooth(NaN)]).toEqual([0, 0.5, 1, 0]);
  });
});

describe('cafecito-cup: canela', () => {
  it('cae solo en el último ~20 %: nada antes, todos los granos en la espuma al final, y se deshace al subir', () => {
    for (const u of [0, 0.3, 1]) {
      const st = grainStart(u);
      expect(st).toBeGreaterThanOrEqual(CINNAMON.from);
      expect(st + CINNAMON.fall).toBeLessThanOrEqual(CINNAMON.to + 1e-9);
      expect(grainFall(0.79, st)).toBe(0);
      expect(grainFall(1, st)).toBe(1);
      expect(grainFall(st + CINNAMON.fall / 2, st)).toBeCloseTo(0.5, 6);
    }
    expect(pourAt(0.8).dust).toBe(0);
    expect(pourAt(0.9).dust).toBeGreaterThan(0);
    expect(pourAt(0.9).dust).toBeLessThan(1);
    let prev = 0;
    for (let i = 0; i <= 100; i++) { const d = pourAt(i / 100).dust; expect(d).toBeGreaterThanOrEqual(prev); prev = d; }
  });
  it('cae desde arriba del centro de la taza y aterriza dentro del labio, sobre el café', () => {
    const level = pourAt(CINNAMON.from).level, y = liquidY(level), R = innerRadiusAt(y);
    for (const [lx, lz] of [[0, 0], [CINNAMON.land, 0], [0, -CINNAMON.land], [-0.55, 0.55]]) for (const h of [0.75, 1.25]) {
      const top = grainPos(0, lx!, lz!, h, y, R);
      expect(Math.hypot(top[0], top[2])).toBeLessThanOrEqual(CINNAMON.spout * R + 1e-9); // sobre el centro
      expect(top[1]).toBeGreaterThan(CUP.z1 + 0.2); // arriba del labio
      const end = grainPos(1, lx!, lz!, h, y, R);
      expect(end[1]).toBeCloseTo(y, 9); // en la superficie
      expect(Math.hypot(end[0], end[2])).toBeLessThan(R * 0.85); // dentro, lejos de la pared
      for (let i = 0; i <= 20; i++) { // nunca atraviesa la pared al bajar
        const q = grainPos(i / 20, lx!, lz!, h, y, R);
        if (q[1] < CUP.z1) expect(Math.hypot(q[0], q[2])).toBeLessThan(innerRadiusAt(q[1]));
      }
    }
  });
  it('el chorro ya casi no está cuando cae la canela', () => {
    expect(pourAt(CINNAMON.from + 0.06).stream).toBe(0);
  });
});

describe('cafecito-cup: cuernito y platón', () => {
  it('base plana en y = 0, siete lóbulos (el del centro más gordo) y puntas delgadas', () => {
    for (let i = 0; i <= 40; i++) {
      const [, y] = croissantPoint(i / 40, -Math.PI / 2);
      expect(y).toBeCloseTo(0, 6);
    }
    expect(CROISSANT.lobes % 2).toBe(1); // impar: un lóbulo en el centro
    const mid = croissantRadius(0.5, 0), groove = croissantRadius(0.5 + 0.5 / CROISSANT.lobes, 0), tip = croissantRadius(0, 0);
    expect(mid).toBeGreaterThan(groove * 1.25);
    expect(mid).toBeCloseTo(CROISSANT.rMax, 6);
    expect(tip).toBeLessThan(0.03);
  });
  it('media luna simétrica con la panza hacia +Z; las capas cruzan en V (espejo de un lado al otro)', () => {
    const belly = croissantPoint(0.5, 0), tipL = croissantPoint(0, 0), tipR = croissantPoint(1, 0);
    expect(belly[2]).toBeGreaterThan(tipL[2]);
    expect(tipL[0]).toBeCloseTo(-tipR[0], 3);
    expect(tipL[2]).toBeCloseTo(tipR[2], 3);
    for (const t of [0.2, 0.33]) expect(croissantRadius(t, 1.2)).toBeCloseTo(croissantRadius(1 - t, 1.2), 6);
  });
  it('el cuernito descansa completo en el fondo del platón, sin tocar la taza', () => {
    for (let i = 0; i <= 30; i++) for (let j = 0; j < 16; j++) {
      const [x, y, z] = croissantWorld(i / 30, (j / 16) * Math.PI * 2);
      expect(onPlateFloor(x, z, 0.05), `t=${i / 30}`).toBe(true);
      expect(Math.hypot(x, z)).toBeGreaterThan(CUP.rRim + 0.04);
      expect(y).toBeGreaterThanOrEqual(PLATE.floor - 1e-6);
    }
  });
  it('la taza se apoya en el fondo del platón y, vista desde arriba, no se sale de su orilla', () => {
    const inRim = (x: number, z: number) => Math.hypot((x - PLATE.cx) / PLATE.sx, z - PLATE.cz) < PLATE.rim - 0.08;
    for (let k = 0; k < 48; k++) {
      const a = (k / 48) * Math.PI * 2;
      expect(onPlateFloor(CUP.rFoot * Math.cos(a), CUP.rFoot * Math.sin(a), 0.3)).toBe(true);
      expect(inRim(CUP.rRim * Math.cos(a), CUP.rRim * Math.sin(a))).toBe(true);
    }
    expect(inRim(0.84, 0)).toBe(true);
  });
});

describe('cafecito-cup: cámara', () => {
  it('3/4 desde arriba: al avanzar sube y no se aleja (más que un poco)', () => {
    const a = cameraAt(0), z = cameraAt(1);
    const dist = (c: typeof a) => Math.hypot(c.pos[0] - c.target[0], c.pos[1] - c.target[1], c.pos[2] - c.target[2]);
    expect(dist(z)).toBeLessThanOrEqual(dist(a) * 1.05);
    const elev = (c: typeof a) => Math.asin((c.pos[1] - c.target[1]) / dist(c));
    expect(elev(z)).toBeGreaterThan(elev(a));
    expect(elev(a)).toBeGreaterThan(0.4);
  });
});

/* Encuadre: proyección hecha a mano aquí (independiente de projectNdc), fov vertical 30°. */
type P3 = [number, number, number];
const sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: P3): P3 => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };
function project(p: P3, cam: { pos: P3; target: P3 }, aspect: number): [number, number] {
  const f = unit(sub(cam.target, cam.pos)), r = unit(cross(f, [0, 1, 0])), u = cross(r, f);
  const d = sub(p, cam.pos), z = dot(d, f), t = Math.tan(Math.PI / 12);
  return [dot(d, r) / (z * t * aspect), dot(d, u) / (z * t)];
}
const inFrame = (p: P3, cam: { pos: P3; target: P3 }, aspect: number, m: number) => {
  const [x, y] = project(p, cam, aspect);
  return Math.abs(x) <= m && Math.abs(y) <= m;
};

describe('cafecito-cup: encuadre', () => {
  // canvas real (640 × 520), celular angosto, cuadrado, 800 × 600 y uno ancho
  const ASPECTS = [640 / 520, 0.62, 1, 800 / 600, 1.9];
  const PS = [0, 0.2, 0.4, 0.6, 0.8, 0.9, 1];
  it('el platón completo (ala y pie), la taza, el cuernito y el vapor caben con margen en todo avance y aspecto', () => {
    for (const asp of ASPECTS) for (const p of PS) {
      const cam = cameraAt(p, asp);
      for (let k = 0; k < 96; k++) {
        const a = (k / 96) * Math.PI * 2;
        for (const y of [0, PLATE.lip]) {
          const q: P3 = [PLATE.cx + 1.462 * PLATE.sx * Math.cos(a), y, PLATE.cz + 1.462 * Math.sin(a)];
          expect(inFrame(q, cam, asp, 0.93), `platón aspecto ${asp} p ${p}`).toBe(true);
        }
        for (const q of [[0.62 * Math.cos(a), 0.66, 0.62 * Math.sin(a)], [0.84 * Math.cos(a), 0.4, 0.84 * Math.sin(a)]] as P3[]) {
          expect(inFrame(q, cam, asp, 0.93), `taza aspecto ${asp} p ${p}`).toBe(true);
        }
      }
      for (let i = 0; i <= 10; i++) for (let j = 0; j < 8; j++) {
        expect(inFrame(croissantWorld(i / 10, (j / 8) * Math.PI * 2), cam, asp, 0.93), `cuernito ${asp} ${p}`).toBe(true);
      }
      for (const q of [[-0.2, 1.55, 0], [0.26, 1.6, 0.07], [CROISSANT_POSE.x, 1, CROISSANT_POSE.z]] as P3[]) {
        expect(inFrame(q, cam, asp, 0.93), `vapor ${asp} ${p}`).toBe(true);
      }
    }
  });
  it('no desperdicia el cuadro: el conjunto llena al menos el 80 % del lado que manda', () => {
    for (const asp of ASPECTS) for (const p of [0, 1]) {
      const cam = cameraAt(p, asp);
      let mx = 0;
      for (const q of FRAME_POINTS) { const [x, y] = project(q, cam, asp); mx = Math.max(mx, Math.abs(x), Math.abs(y)); }
      expect(mx, `aspecto ${asp} p ${p}`).toBeGreaterThan(0.8);
    }
  });
  it('la caja del cuernito (la usa el encuadre) contiene todo el cuernito', () => {
    for (let i = 0; i <= 100; i++) for (let j = 0; j < 48; j++) {
      const q = croissantWorld(i / 100, (j / 48) * Math.PI * 2);
      for (let k = 0; k < 3; k++) { expect(q[k]).toBeGreaterThanOrEqual(CROISSANT_BOX[0][k]!); expect(q[k]).toBeLessThanOrEqual(CROISSANT_BOX[1][k]!); }
    }
  });
  it('la proyección del módulo coincide con la de la prueba', () => {
    const cam = cameraAt(0.5);
    const [x, y] = projectNdc([0.3, 0.4, -0.2], cam);
    const [x2, y2] = project([0.3, 0.4, -0.2], cam, 640 / 520);
    expect(x).toBeCloseTo(x2, 6); expect(y).toBeCloseTo(y2, 6);
  });
});
