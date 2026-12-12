import { describe, expect, it } from 'vitest';
import { OBRA, ORBIT_RADIUS, ORBIT_TARGET, approach, cameraAt, columnGrid, easeOutCubic, facadeBays, halfX, halfZ, hookTarget, jibAim, latticeMembers, levelBase, obraAt, riseIn, wants3d } from './grupo-basalto-obra';
import { stageName } from './grupo-basalto-motion';

const steps = Array.from({ length: 201 }, (_, i) => i / 200);

describe('obra 3D: retícula y fachada', () => {
  it('15 columnas en ejes de 4 m, centradas', () => {
    const g = columnGrid();
    expect(g).toHaveLength((OBRA.baysX + 1) * (OBRA.baysZ + 1));
    expect(Math.min(...g.map((c) => c[0]))).toBe(-halfX);
    expect(Math.max(...g.map((c) => c[1]))).toBe(halfZ);
  });
  it('fachada: piedra en los extremos del frente y vidrio al centro', () => {
    const f = facadeBays(0);
    expect(f).toHaveLength(2 * (OBRA.baysX + OBRA.baysZ));
    const front = f.filter((b) => b.rotY === 0);
    expect(front.map((b) => b.stone)).toEqual([true, false, false, true]);
    expect(f.every((b) => Math.abs(b.x) <= halfX + 1 && Math.abs(b.z) <= halfZ + 1)).toBe(true);
    // los costados alternan por nivel
    expect(facadeBays(1).filter((b) => b.rotY === Math.PI / 2).map((b) => b.stone)).not.toEqual(facadeBays(0).filter((b) => b.rotY === Math.PI / 2).map((b) => b.stone));
  });
  it('cotas de nivel sobre la cimentación', () => {
    expect(levelBase(0)).toBe(OBRA.found);
    expect(levelBase(OBRA.levels)).toBeCloseTo(OBRA.found + OBRA.levels * OBRA.levelH);
    expect(levelBase(OBRA.levels)).toBeLessThan(OBRA.crane.height - 2); // la pluma libra la azotea
  });
});

describe('obra 3D: calendario por nivel', () => {
  it('p = 0 es el terreno vacío y p = 1 el edificio terminado', () => {
    const a = obraAt(0);
    expect([a.found, a.crane, ...a.struct, ...a.skin].every((v) => v === 0)).toBe(true);
    const z = obraAt(1);
    expect([z.stakes, z.found, z.crane, ...z.struct, ...z.skin].every((v) => v === 1)).toBe(true);
    expect(obraAt(5)).toEqual(obraAt(1));
  });
  it('todo es monótono y los niveles suben en orden', () => {
    let prev = obraAt(0);
    for (const p of steps) {
      const s = obraAt(p);
      for (let k = 0; k < OBRA.levels; k++) {
        expect(s.struct[k]).toBeGreaterThanOrEqual(prev.struct[k]!);
        expect(s.skin[k]).toBeGreaterThanOrEqual(prev.skin[k]!);
        if (k > 0) expect(s.struct[k]).toBeLessThanOrEqual(s.struct[k - 1]!);
        if (k > 0) expect(s.skin[k]).toBeLessThanOrEqual(s.skin[k - 1]!);
        expect(s.skin[k]! > 0 ? s.struct[k] : 1).toBe(1); // no hay fachada sin estructura terminada
      }
      prev = s;
    }
  });
  it('coincide con las etiquetas: terreno, estructura y fachada y vidrio', () => {
    expect(obraAt(0.19).found).toBe(1);
    expect(stageName(0.19)).toBe('terreno');
    expect(obraAt(0.4).struct.some((v) => v > 0 && v < 1)).toBe(true);
    expect(stageName(0.4)).toBe('estructura');
    expect(obraAt(0.62).struct.every((v) => v === 1)).toBe(true);
    expect(obraAt(0.8).skin.some((v) => v > 0 && v < 1)).toBe(true);
    expect(stageName(0.8)).toBe('acabados');
  });
  it('las piezas entran desde abajo con ease-out', () => {
    expect(riseIn(0, 2)).toEqual({ scale: 0.001, dy: -2 });
    expect(riseIn(1, 2)).toEqual({ scale: 1, dy: -0 });
    expect(riseIn(0.5, 2).scale).toBeCloseTo(easeOutCubic(0.5));
    expect(easeOutCubic(0.5)).toBeGreaterThan(0.5);
  });
});

describe('obra 3D: grúa y cámara', () => {
  it('el gancho siempre queda al alcance de la pluma y bajo ella, y su recorrido es continuo', () => {
    let last = hookTarget(0);
    for (const p of steps) {
      const h = hookTarget(p);
      const { radius } = jibAim(h[0], h[2]);
      expect(radius).toBeLessThanOrEqual(OBRA.crane.jib - 1);
      expect(Math.hypot(h[0] - OBRA.crane.x, h[2] - OBRA.crane.z)).toBeLessThanOrEqual(OBRA.crane.jib - 1);
      expect(h[1]).toBeLessThan(OBRA.crane.height - 1);
      expect(Math.hypot(h[0] - last[0], h[1] - last[1], h[2] - last[2])).toBeLessThan(2.5);
      last = h;
    }
  });
  it('durante la estructura el gancho sube con el nivel que se cuela', () => {
    expect(hookTarget(0.5)[1]).toBeGreaterThan(hookTarget(0.25)[1]);
    expect(hookTarget(0.25)[1]).toBeGreaterThan(levelBase(1));
  });
  it('jibAim apunta la pluma (+x local) hacia el punto', () => {
    const a = jibAim(OBRA.crane.x + 10, OBRA.crane.z);
    expect(a.angle).toBeCloseTo(0);
    expect(a.radius).toBeCloseTo(10);
    const b = jibAim(OBRA.crane.x, OBRA.crane.z - 10);
    expect(Math.cos(b.angle)).toBeCloseTo(0);
    expect(-Math.sin(b.angle)).toBeCloseTo(-1); // rotation.y = θ lleva (1,0,0) a (cos θ, 0, −sin θ)
    expect(jibAim(OBRA.crane.x, OBRA.crane.z).radius).toBe(3);
  });
  it('la cámara orbita a radio fijo, rodea y baja', () => {
    const a = cameraAt(0), z = cameraAt(1);
    for (const c of [a, cameraAt(0.5), z]) {
      const d = Math.hypot(c.pos[0] - ORBIT_TARGET[0], c.pos[1] - ORBIT_TARGET[1], c.pos[2] - ORBIT_TARGET[2]);
      expect(d).toBeCloseTo(ORBIT_RADIUS, 5);
    }
    expect(z.pos[1]).toBeLessThan(a.pos[1]);
    expect(Math.sign(a.pos[0] - ORBIT_TARGET[0])).not.toBe(Math.sign(z.pos[0] - ORBIT_TARGET[0]));
    expect(z.pos[2]).toBeGreaterThan(ORBIT_TARGET[2]); // siempre del lado del frente
  });
  it('celosía: montantes, anillos y diagonales dentro de la sección', () => {
    const m = latticeMembers(24, 1.4, 2);
    expect(m).toHaveLength(4 + 13 * 4 + 12 * 4);
    expect(m.every(([a, b]) => [a, b].every((v) => Math.abs(v[0]) <= 0.7 && Math.abs(v[2]) <= 0.7 && v[1] >= 0 && v[1] <= 24))).toBe(true);
    expect(m.filter(([a, b]) => a[1] !== b[1] && (a[0] !== b[0] || a[2] !== b[2]))).toHaveLength(48);
  });
});

describe('obra 3D: suavizado y decisión', () => {
  it('approach converge sin pasarse y llega exacto', () => {
    let v = 0;
    for (let i = 0; i < 200; i++) { const n = approach(v, 1, 16); expect(n).toBeGreaterThanOrEqual(v); expect(n).toBeLessThanOrEqual(1); v = n; }
    expect(v).toBe(1);
    expect(approach(0.5, 0.5, 16)).toBe(0.5);
    expect(approach(0, 1, 10_000)).toBeLessThan(1); // una pausa larga no hace saltar
  });
  it('respaldo fijo solo con movimiento reducido, sin WebGL2, ≤ 2 GB o Save-Data', () => {
    const ok = { reduced: false, webgl2: true };
    expect(wants3d(ok)).toBe(true);
    expect(wants3d({ ...ok, deviceMemory: 4 })).toBe(true);
    expect(wants3d({ ...ok, deviceMemory: 2 })).toBe(false);
    expect(wants3d({ ...ok, deviceMemory: 0.5 })).toBe(false);
    expect(wants3d({ ...ok, saveData: true })).toBe(false);
    expect(wants3d({ ...ok, reduced: true })).toBe(false);
    expect(wants3d({ ...ok, webgl2: false })).toBe(false);
  });
});
