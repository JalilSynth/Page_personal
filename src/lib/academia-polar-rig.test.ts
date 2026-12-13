import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { leerGlbMini } from './glb-mini';
import { HUESOS, INDICE, SALUDO, brazoSaludo, pesosCadena, pesosVertice, poseOso, resorte, top4, CADENAS, type V3 } from './academia-polar-rig';

const glb = readFileSync('public/models/academia-polar/v1/oso.glb');
const mallas = leerGlbMini(glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength));
const verts = (nombre: string): V3[] => {
  const m = mallas.find((x) => x.name === nombre)!;
  const a = m.position.array, out: V3[] = [];
  for (let i = 0; i < a.length; i += 3) out.push([0, 1, 2].map((c) => (a[i + c]! / 32767) * m.scale[c]! + m.translation[c]!) as V3);
  return out;
};

describe('esqueleto del osito', () => {
  it('cada hueso tiene a su padre antes que él y los nombres no se repiten', () => {
    HUESOS.forEach((h, i) => { if (h.padre) expect(INDICE[h.padre]).toBeLessThan(i); });
    expect(new Set(HUESOS.map((h) => h.n)).size).toBe(HUESOS.length);
  });
  it('los pesos de una cadena suman 1 y cambian suave en el codo (sin bisagra)', () => {
    const c = CADENAS.brazo_d;
    let antes = 1;
    for (let k = 0; k <= 40; k++) {
      const u = k / 40;
      const p: V3 = [0.5 + (0.53 - 0.5) * u, 1.06 + (0.4 - 1.06) * u, 0.08 + (0.58 - 0.08) * u];
      const w = pesosCadena(p, c);
      expect([...w.values()].reduce((s, x) => s + x, 0)).toBeCloseTo(1, 5);
      const h = w.get('hombro_d') ?? 0;
      expect(antes - h).toBeLessThan(0.25); // ningún salto brusco
      antes = h;
    }
  });
  it('todos los vértices con piel quedan pesados y normalizados; el brazo usa sus tres articulaciones', () => {
    for (const nombre of ['cuerpo', 'brazo', 'cabeza', 'bufanda', 'birrete']) {
      const usados = new Set<number>();
      for (const p of verts(nombre)) {
        const w = top4(pesosVertice(nombre, p));
        expect(w.w.reduce((s, x) => s + x, 0)).toBeCloseTo(1, 5);
        w.i.forEach((i, k) => { if (w.w[k]! > 0.3) usados.add(i); });
      }
      if (nombre === 'brazo') for (const n of ['hombro_d', 'codo_d', 'muneca_d'] as const) expect(usados.has(INDICE[n]), n).toBe(true);
      if (nombre === 'cuerpo') for (const n of ['raiz', 'pecho', 'muneca_i', 'pie_d', 'pie_i'] as const) expect(usados.has(INDICE[n]), n).toBe(true);
      if (nombre === 'cabeza') for (const n of ['oreja_i', 'oreja_d'] as const) expect(usados.has(INDICE[n]), n).toBe(true);
    }
  });
});

describe('saludo con todo el cuerpo', () => {
  it('anticipa (se encoge), se estira arriba, entrecierra los ojos felices y regresa al reposo', () => {
    const pose = (s: number) => poseOso({ t: 0, saludo: s, mira: [0, 0, 0] });
    expect(pose(SALUDO.anticipa * 0.95).estira).toBeLessThan(0.98);
    expect(pose(1.2).estira).toBeGreaterThan(1.0);
    expect(pose(1.2).ojos).toBeLessThan(0.8);
    expect(pose(1.2).huesos.cabeza![2]).toBeLessThan(-0.1); // ladea la cabeza hacia la pata
    expect(pose(SALUDO.total + 1).estira).toBeCloseTo(1, 1);
  });
  it('acción superpuesta: la muñeca va detrás del codo durante el meneo', () => {
    // El pico del meneo de la muñeca llega después que el del codo.
    let tc = 0, tm = 0, mc = -9, mm = -9;
    for (let t = 1.0; t < 1.0 + 1 / SALUDO.hz; t += 0.005) {
      const b = brazoSaludo(t);
      if (b.codo[2] > mc) { mc = b.codo[2]; tc = t; }
      if (b.muneca[2] > mm) { mm = b.muneca[2]; tm = t; }
    }
    const desfase = (((tm - tc) * SALUDO.hz) % 1 + 1) % 1;
    expect(desfase).toBeGreaterThan(0.05);
    expect(desfase).toBeLessThan(0.6);
  });
  it('el resorte rebota y se asienta en su meta, igual con pasos largos o cortos', () => {
    let a = { x: 0, v: 0 }, b = { x: 0, v: 0 }, pasa = false;
    for (let i = 0; i < 60; i++) { a = resorte(a, 1, 1 / 30); if (a.x > 1.02) pasa = true; }
    for (let i = 0; i < 240; i++) b = resorte(b, 1, 1 / 120);
    expect(pasa).toBe(true);
    expect(a.x).toBeCloseTo(1, 2);
    expect(a.x).toBeCloseTo(b.x, 3);
  });
});
