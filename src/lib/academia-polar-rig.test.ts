import { describe, expect, it } from 'vitest';
import { ART, PIEZAS, mallar, type Pieza } from './academia-polar-modelo';
import { HUESOS, INDICE, SALUDO, alMundo, aReposo, brazoSaludo, cinematica, type Hueso, pesosCadena, pesosVertice, poseOso, resorte, top4, CADENAS, type V3 } from './academia-polar-rig';

const mallas = Object.fromEntries(Object.entries(PIEZAS).map(([n, p]) => [n, mallar(p.sdf, p.min, p.max, 0.04)])) as Record<Pieza, ReturnType<typeof mallar>>;
const verts = (nombre: Pieza): V3[] => {
  const a = mallas[nombre].pos, out: V3[] = [];
  for (let i = 0; i < a.length; i += 3) out.push([a[i]!, a[i + 1]!, a[i + 2]!]);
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
      const a = HUESOS[INDICE.hombro_d]!.p, b = c.punta;
      const p: V3 = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
      const w = pesosCadena(p, c);
      expect([...w.values()].reduce((s, x) => s + x, 0)).toBeCloseTo(1, 5);
      const h = w.get('hombro_d') ?? 0;
      expect(antes - h).toBeLessThan(0.25); // ningún salto brusco
      antes = h;
    }
  });
  it('todos los vértices con piel quedan pesados y normalizados; el brazo usa sus tres articulaciones', () => {
    for (const nombre of Object.keys(PIEZAS) as Pieza[]) {
      const usados = new Set<number>();
      for (const p of verts(nombre)) {
        const w = top4(pesosVertice(nombre, p));
        expect(w.w.reduce((s, x) => s + x, 0)).toBeCloseTo(1, 5);
        w.i.forEach((i, k) => { if (w.w[k]! > 0.3) usados.add(i); });
      }
      if (nombre === 'brazo_d') for (const n of ['hombro_d', 'codo_d', 'muneca_d'] as const) expect(usados.has(INDICE[n]), n).toBe(true);
      if (nombre === 'pierna_i') for (const n of ['cadera_i', 'rodilla_i', 'pie_i'] as const) expect(usados.has(INDICE[n]), n).toBe(true);
      if (nombre === 'cuerpo') for (const n of ['raiz', 'columna', 'pecho'] as const) expect(usados.has(INDICE[n]), n).toBe(true);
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
    expect(Math.abs(pose(1.2).huesos.cabeza![2])).toBeLessThan(0.1); // ladeo leve: la cabeza deja sitio a la pata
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

describe('sin choques: los brazos no atraviesan la cara ni el cuerpo en ningún cuadro', () => {
  const lerp = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const m = (p: V3, s: number): V3 => [p[0] * s, p[1], p[2]];
  // Esferas que cubren cada brazo (hueso, punto en reposo, radio, tramo).
  const brazo = (l: 'd' | 'i', s: number) => [
    ...[0.5, 0.75, 1].map((t) => [`hombro_${l}`, lerp(m(ART.hombro, s), m(ART.codo, s), t), 0.15, 'sup'] as const),
    ...[0.33, 0.66, 1].map((t) => [`codo_${l}`, lerp(m(ART.codo, s), m(ART.muneca, s), t), 0.14, 'ante'] as const),
    [`muneca_${l}`, m(ART.pata, s), 0.16, 'pata'] as const,
  ];
  it('en reposo, al saludar y al regresar (60 cuadros por segundo, varias fases del reposo)', () => {
    let cara = 9, cuerpoD = 9, reposoD = 9, cadera = 9, pataCadera = 9;
    for (let ts = -0.3; ts <= SALUDO.total + 0.8; ts += 1 / 60) for (const t0 of [0, 1.5, 3.1, 4.6]) {
      const k = cinematica(poseOso({ t: t0 + Math.max(0, ts), saludo: ts, mira: [0, 0, 0] }).huesos);
      for (const [l, s] of [['d', 1], ['i', -1]] as const) for (const [h, q, r, tramo] of brazo(l, s)) {
        const w = alMundo(k, h as Hueso, q);
        cara = Math.min(cara, PIEZAS.cabeza.sdf(...aReposo(k, 'cabeza', w)) - r);
        const dc = PIEZAS.cuerpo.sdf(...aReposo(k, 'columna', w)) - r;
        if (l === 'd' && tramo !== 'sup') { if (ts > 0 && ts < SALUDO.total) cuerpoD = Math.min(cuerpoD, dc); else reposoD = Math.min(reposoD, dc); }
        if (l === 'i' && tramo === 'ante') cadera = Math.min(cadera, dc);
        if (l === 'i' && tramo === 'pata') pataCadera = Math.min(pataCadera, dc);
      }
    }
    expect(cara).toBeGreaterThan(0.01); // nada toca la cabeza (orejas incluidas)
    expect(reposoD).toBeGreaterThan(-0.12); // el brazo suelto descansa contra el costado (peluche)
    expect(cuerpoD).toBeGreaterThan(reposoD - 0.005); // y al saludar nunca se mete más que en reposo
    expect(cadera).toBeGreaterThan(-0.04); // el antebrazo de la mano en la cadera queda por fuera
    expect(pataCadera).toBeGreaterThan(-0.07); // la pata se apoya (peluche: se hunde apenas)
    expect(pataCadera).toBeLessThan(0.01); // pero sí toca la cadera
  });
});
