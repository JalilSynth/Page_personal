import { readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { leerGlbMini } from './glb-mini';
import {
  CAMARA, GRUPO, MATERIAL, OJO_D, OJO_I, PARPADEOS, PIV_BRAZO, PIV_CABEZA, POSTER, SALUDO_S, acercar, aperturaOjos, mirada, respiracion,
} from './academia-polar-oso';
import { brazoSaludo, poseOso } from './academia-polar-rig';

const glb = readFileSync('public/models/academia-polar/v1/oso.glb');
const buf = glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength);

describe('GLB del osito (lector mínimo)', () => {
  const mallas = leerGlbMini(buf);
  it('trae las 8 mallas esperadas, cada una con su grupo y su material', () => {
    expect(mallas.map((m) => m.name).sort()).toEqual(['birrete', 'brazo', 'bufanda', 'cabeza', 'cuerpo', 'ojo_d', 'ojo_i', 'rasgos']);
    for (const m of mallas) { expect(GRUPO[m.name], m.name).toBeTruthy(); expect(MATERIAL[m.name], m.name).toBeTruthy(); }
  });
  it('atributos completos: color en todas, UV en las que llevan textura, índices dentro de rango', () => {
    for (const m of mallas) {
      const n = m.position.array.length / 3;
      expect(m.normal.array.length / 3).toBe(n);
      expect(m.color?.array.length).toBe(n * 4);
      if (MATERIAL[m.name] !== 'brillo') expect(m.uv?.array.length, m.name).toBe(n * 2);
      expect(m.index.length % 3).toBe(0);
      expect(Math.max(...m.index)).toBeLessThan(n);
    }
  });
  it('las posiciones (ya sin cuantizar) forman un oso sentado de ~2.7 de alto, de frente', () => {
    let minY = Infinity, maxY = -Infinity, maxZ = -Infinity;
    for (const m of mallas) {
      const a = m.position.array, k = m.position.normalized ? 32767 : 1;
      for (let i = 0; i < a.length; i += 3) {
        const y = (a[i + 1]! / k) * m.scale[1] + m.translation[1], z = (a[i + 2]! / k) * m.scale[2] + m.translation[2];
        minY = Math.min(minY, y); maxY = Math.max(maxY, y); maxZ = Math.max(maxZ, z);
      }
    }
    expect(minY).toBeGreaterThan(-0.05);
    expect(minY).toBeLessThan(0.1);
    expect(maxY).toBeGreaterThan(2.4);
    expect(maxY).toBeLessThan(2.9);
    expect(maxZ).toBeGreaterThan(0.6); // la nariz y las patas apuntan a +z
  });
  it('rechaza lo que no es GLB', () => {
    expect(() => leerGlbMini(new ArrayBuffer(16))).toThrow();
  });
  it('modelo y póster dentro del presupuesto', () => {
    expect(statSync('public/models/academia-polar/v1/oso.glb').size).toBeLessThan(300 * 1024); // sin texturas (estilo toon)
    for (const w of [400, 600]) expect(statSync(`public/samples/academia-polar/v2/oso-${w}.avif`).size).toBeLessThan(30 * 1024);
  });
});

describe('animación del osito', () => {
  it('el saludo sube el brazo, lo menea desde el codo y lo baja; fuera de su tiempo todo es 0', () => {
    expect(brazoSaludo(-1).hombro).toEqual([0, 0, 0]);
    expect(brazoSaludo(SALUDO_S + 0.1).codo).toEqual([0, 0, 0]);
    expect(brazoSaludo(0.15).hombro[2]).toBeLessThan(0); // anticipación: primero se recoge
    expect(brazoSaludo(1).hombro[2]).toBeGreaterThan(2); // arriba
    const codo = [1.0, 1.15, 1.3, 1.45, 1.6].map((t) => brazoSaludo(t).codo[2]);
    expect(Math.max(...codo) - Math.min(...codo)).toBeGreaterThan(0.5); // menea el antebrazo
    expect(Math.abs(brazoSaludo(SALUDO_S - 0.01).hombro[2])).toBeLessThan(0.05);
    // Al terminar, cuerpo y cabeza vuelven a la pose de reposo.
    const fin = poseOso({ t: 10, saludo: SALUDO_S + 1, mira: [0, 0, 0] });
    expect(fin.huesos.hombro_d).toEqual([0, 0, 0]);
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
  it('pivotes y cámara coherentes con el modelo', () => {
    expect(PIV_CABEZA[1]).toBeLessThan(OJO_I[1]);
    expect(PIV_BRAZO[0]).toBeGreaterThan(0);
    expect(OJO_I[0]).toBe(-OJO_D[0]);
    expect(POSTER.w / POSTER.h).toBeCloseTo(5 / 6);
    expect(CAMARA.pos[2]).toBeGreaterThan(5);
  });
});
