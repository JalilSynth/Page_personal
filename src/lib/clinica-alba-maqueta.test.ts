import { describe, expect, it } from 'vitest';
import { CAM_KEYS, LAYOUT, PALETTE, WALL_H, allFaces, cameraAt, ease, fovFor, itemFaces, legAt, meshData, posterSvg, projector, shade, walkProgress, wall, type Vec3 } from './clinica-alba-maqueta';

const len = (v: Vec3) => Math.hypot(v[0], v[1], v[2]);

describe('clinica-alba maqueta: planta', () => {
  it('muros partidos en tramos de 1 m como máximo y con los huecos de las puertas', () => {
    const w = wall(-6, 0, 6, 0, [[-3, -2], [1.5, 2.5]]);
    expect(w.every((it) => it.size[0] <= 1.0001 && it.size[1] === WALL_H && it.cut)).toBe(true);
    const total = w.reduce((s, it) => s + it.size[0], 0);
    expect(total).toBeCloseTo(12 - 2, 5);
    // nada cae dentro de un hueco
    for (const it of w) {
      const x0 = it.at[0] - it.size[0] / 2, x1 = it.at[0] + it.size[0] / 2;
      expect(x1 <= -3 + 1e-9 || x0 >= -2 - 1e-9).toBe(true);
      expect(x1 <= 1.5 + 1e-9 || x0 >= 2.5 - 1e-9).toBe(true);
    }
    const v = wall(0.6, -4, 0.6, 0);
    expect(v.every((it) => it.size[2] <= 1.0001 && it.size[0] < 0.2)).toBe(true);
  });

  it('todo cabe en la tabla de la maqueta y usa colores de la paleta', () => {
    for (const it of LAYOUT) {
      expect(Math.abs(it.at[0]) + it.size[0] / 2).toBeLessThanOrEqual(6.5 + 1e-9);
      expect(Math.abs(it.at[2]) + it.size[2] / 2).toBeLessThanOrEqual(4.5 + 1e-9);
      expect(it.at[1] + it.size[1]).toBeLessThanOrEqual(WALL_H + 0.2); // nada sobresale mucho del corte
      expect(PALETTE[it.mat]).toMatch(/^#[0-9a-f]{6}$/);
    }
    // el color de la marca solo en pocos detalles
    expect(LAYOUT.filter((it) => it.mat === 'accent').length).toBeLessThanOrEqual(6);
  });

  it('caras planas con normales unitarias que apuntan hacia afuera de la pieza', () => {
    for (const it of LAYOUT.slice(0, 40).concat(LAYOUT.filter((x) => x.shape !== 'box'))) {
      const c: Vec3 = [it.at[0], it.at[1] + it.size[1] / 2, it.at[2]];
      for (const f of itemFaces(it)) {
        expect(len(f.n)).toBeCloseTo(1, 6);
        const m = f.pts.reduce<Vec3>((s, p) => [s[0] + p[0] / f.pts.length, s[1] + p[1] / f.pts.length, s[2] + p[2] / f.pts.length], [0, 0, 0]);
        const out = (m[0] - c[0]) * f.n[0] + (m[1] - c[1]) * f.n[1] + (m[2] - c[2]) * f.n[2];
        expect(out).toBeGreaterThan(0);
      }
    }
  });

  it('meshData: triángulos por material, posiciones y normales del mismo largo', () => {
    const d = meshData();
    expect(Object.keys(d).sort()).toEqual(Object.keys(PALETTE).sort());
    for (const k of Object.values(d)) {
      expect(k.position.length % 9).toBe(0);
      expect(k.normal.length).toBe(k.position.length);
    }
    const tris = Object.values(d).reduce((s, k) => s + k.position.length / 9, 0);
    expect(tris).toBeLessThan(6000); // low-poly de verdad
    expect(allFaces().length).toBeGreaterThan(300);
  });
});

describe('clinica-alba maqueta: recorrido', () => {
  it('tres puntos en orden: recepción, sala de espera, consultorio', () => {
    expect(CAM_KEYS.map((k) => k.room)).toEqual(['Recepción', 'Sala de espera', 'Consultorio']);
    for (const k of CAM_KEYS) expect(k.pos[1]).toBeGreaterThan(WALL_H * 3); // por encima de los muros cortados
  });

  it('suavizado y pausas: quieto en cada punto, mezcla monótona entre puntos', () => {
    expect(ease(0)).toBe(0);
    expect(ease(1)).toBe(1);
    expect(ease(0.5)).toBeCloseTo(0.5, 6);
    expect(legAt(0)).toEqual({ i: 0, f: 0 });
    expect(legAt(0.05).f).toBe(0);
    expect(legAt(0.5).f === 1 || legAt(0.5).f === 0).toBe(true);
    expect(legAt(1)).toEqual({ i: 1, f: 1 });
    let prev = -1;
    for (let p = 0; p <= 1.0001; p += 0.01) {
      const { i, f } = legAt(p);
      const v = i + f;
      expect(v).toBeGreaterThanOrEqual(prev - 1e-9);
      prev = v;
    }
  });

  it('cameraAt: extremos en recepción y consultorio, cuarto más cercano', () => {
    expect(cameraAt(0).pos).toEqual(CAM_KEYS[0]!.pos);
    expect(cameraAt(1).target).toEqual(CAM_KEYS[2]!.target);
    expect(cameraAt(0).room).toBe(0);
    expect(cameraAt(0.5).room).toBe(1);
    expect(cameraAt(1).room).toBe(2);
    expect(cameraAt(-3)).toEqual(cameraAt(0));
    expect(cameraAt(7)).toEqual(cameraAt(1));
  });

  it('walkProgress: 0 al entrar por abajo, 1 al llegar arriba, recortado', () => {
    expect(walkProgress(900 * 0.9, 900)).toBe(0);
    expect(walkProgress(900 * 0.25, 900)).toBeCloseTo(1, 9);
    expect(walkProgress(2000, 900)).toBe(0);
    expect(walkProgress(-500, 900)).toBe(1);
    expect(walkProgress(500, 0)).toBe(0);
    expect(walkProgress(400, 900)).toBeGreaterThan(walkProgress(600, 900));
  });

  it('fovFor: igual a 16:10 o más ancho; más campo en vertical, con tope', () => {
    expect(fovFor(16 / 10)).toBe(38);
    expect(fovFor(2)).toBe(38);
    expect(fovFor(4 / 3)).toBeGreaterThan(38);
    expect(fovFor(0.4)).toBeLessThanOrEqual(60);
  });

  it('projector: el objetivo cae al centro de la imagen', () => {
    const k = CAM_KEYS[1]!;
    const [x, y] = projector(k.pos, k.target, 38, 960, 600)(k.target);
    expect(x).toBeCloseTo(480, 6);
    expect(y).toBeCloseTo(300, 6);
  });
});

describe('clinica-alba maqueta: póster', () => {
  it('SVG decorativo, determinista, sin style y con el color de la marca', () => {
    const svg = posterSvg();
    expect(svg).toBe(posterSvg());
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg).toContain('aria-hidden="true"');
    expect(svg).toContain('viewBox="0 0 960 600"');
    expect(svg).not.toMatch(/style=/);
    expect((svg.match(/<polygon/g) ?? []).length).toBeGreaterThan(200);
    expect(svg.length).toBeLessThan(90_000);
  });

  it('shade: más claro hacia la luz que de espaldas', () => {
    const lum = (c: string) => parseInt(c.slice(1, 3), 16) + parseInt(c.slice(3, 5), 16) + parseInt(c.slice(5, 7), 16);
    expect(lum(shade('#cfe6e3', [0, 1, 0]))).toBeGreaterThan(lum(shade('#cfe6e3', [0, 0, -1])));
    expect(shade('#14727a', [0, 1, 0])).toMatch(/^#[0-9a-f]{6}$/);
  });
});
