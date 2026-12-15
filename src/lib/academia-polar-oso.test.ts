import { statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CAMARA, PARPADEOS, POSTER, SALUDO_S, acercar, aperturaOjos, mirada, respiracion } from './academia-polar-oso';
import { BRAZO_SUELTO, brazoSaludo, poseOso } from './academia-polar-rig';

describe('póster del osito', () => {
  it('póster 5:6 dentro del presupuesto (no se descarga ningún modelo)', () => {
    expect(POSTER.w / POSTER.h).toBeCloseTo(5 / 6);
    for (const w of [400, 600]) expect(statSync(`public/samples/academia-polar/v3/oso-${w}.avif`).size).toBeLessThan(30 * 1024);
    expect(CAMARA.pos[2]).toBeGreaterThan(5);
  });
});

describe('animación del osito', () => {
  it('el saludo sube el brazo, lo menea desde el codo y lo baja; fuera de su tiempo todo es 0', () => {
    expect(brazoSaludo(-1).hombro).toEqual([0, 0, 0]);
    expect(brazoSaludo(SALUDO_S + 0.1).codo).toEqual([0, 0, 0]);
    expect(brazoSaludo(0.15).hombro[0]).toBeLessThan(0); // anticipación: primero se echa un poco atrás
    expect(brazoSaludo(1).hombro[2]).toBeGreaterThan(0.4); // arriba, hacia afuera
    expect(brazoSaludo(1).codo[2]).toBeGreaterThan(0.8); // antebrazo arriba
    const codo = [1.0, 1.15, 1.3, 1.45, 1.6].map((t) => brazoSaludo(t).codo[2]);
    expect(Math.max(...codo) - Math.min(...codo)).toBeGreaterThan(0.2); // menea el antebrazo
    expect(Math.abs(brazoSaludo(SALUDO_S - 0.01).hombro[2])).toBeLessThan(0.05);
    // Al terminar, cuerpo y cabeza vuelven a la pose de reposo.
    const fin = poseOso({ t: 10, saludo: SALUDO_S + 1, mira: [0, 0, 0] });
    expect(fin.huesos.hombro_d![2]).toBeCloseTo(BRAZO_SUELTO[2], 1);
    expect(fin.ojos).toBe(1);
  });
  it('parpadea cada pocos segundos (uno doble) y casi siempre tiene los ojos abiertos', () => {
    let cerrados = 0, parpadeos = 0, antes = 1;
    const total = PARPADEOS.reduce((s, x) => s + x, 0);
    for (let t = 0; t < total; t += 0.005) {
      const v = aperturaOjos(t);
      expect(v).toBeGreaterThanOrEqual(0.08 - 1e-9);
      expect(v).toBeLessThanOrEqual(1);
      if (v < 0.5) cerrados++;
      if (v < 0.2 && antes >= 0.2) parpadeos++;
      antes = v;
    }
    expect(parpadeos).toBe(PARPADEOS.length);
    expect(cerrados * 0.005).toBeLessThan(0.6);
    expect(aperturaOjos(1)).toBe(1);
  });
  it('respira poquito', () => {
    expect(respiracion(0)).toBe(1);
    expect(Math.abs(respiracion(0.85) - 1)).toBeCloseTo(0.014, 3);
  });
  it('mira al puntero y, al bajar por la página, hacia abajo (la ruta)', () => {
    expect(mirada(1, 0, 0).y).toBeGreaterThan(0);
    expect(mirada(-1, 0, 0).y).toBeLessThan(0);
    expect(mirada(0, 1, 0).x).toBeLessThan(0);
    expect(mirada(0, 0, 1).x).toBeGreaterThan(mirada(0, 0, 0).x);
    expect(mirada(9, -9, 9).x).toBeLessThanOrEqual(0.45);
    expect(acercar(0, 1, 10)).toBeCloseTo(1, 5);
    expect(acercar(0, 1, 0)).toBe(0);
  });
});
