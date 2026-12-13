import { describe, expect, it } from 'vitest';
import { PIEZAS, alFrente, colorVertice, elipsoide, mallar, union, type V3 } from './academia-polar-modelo';

describe('modelo por código del osito', () => {
  it('surface nets: una esfera sale cerrada, del radio correcto y con normales hacia afuera', () => {
    const m = mallar(elipsoide([0, 0, 0], [0.5, 0.5, 0.5]), [-0.7, -0.7, -0.7], [0.7, 0.7, 0.7], 0.05);
    expect(m.index.length % 3).toBe(0);
    for (let i = 0; i < m.pos.length; i += 3) {
      const r = Math.hypot(m.pos[i]!, m.pos[i + 1]!, m.pos[i + 2]!);
      expect(r).toBeGreaterThan(0.47);
      expect(r).toBeLessThan(0.53);
      expect(m.pos[i]! * m.nor[i]! + m.pos[i + 1]! * m.nor[i + 1]! + m.pos[i + 2]! * m.nor[i + 2]!).toBeGreaterThan(0);
    }
    // Cerrada: cada arista la comparten exactamente dos triángulos.
    const aristas = new Map<string, number>();
    for (let t = 0; t < m.index.length; t += 3) for (let k = 0; k < 3; k++) {
      const a = m.index[t + k]!, b = m.index[t + ((k + 1) % 3)]!;
      const key = a < b ? `${a},${b}` : `${b},${a}`;
      aristas.set(key, (aristas.get(key) ?? 0) + 1);
    }
    expect([...aristas.values()].every((v) => v === 2)).toBe(true);
    // Triángulos hacia afuera (sentido antihorario visto desde fuera).
    let fuera = 0;
    for (let t = 0; t < m.index.length; t += 3) {
      const [a, b, c] = [m.index[t]! * 3, m.index[t + 1]! * 3, m.index[t + 2]! * 3];
      const u = [m.pos[b]! - m.pos[a]!, m.pos[b + 1]! - m.pos[a + 1]!, m.pos[b + 2]! - m.pos[a + 2]!];
      const v = [m.pos[c]! - m.pos[a]!, m.pos[c + 1]! - m.pos[a + 1]!, m.pos[c + 2]! - m.pos[a + 2]!];
      const n = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
      if (n[0]! * m.pos[a]! + n[1]! * m.pos[a + 1]! + n[2]! * m.pos[a + 2]! > 0) fuera++;
    }
    expect(fuera).toBe(m.index.length / 3);
  });
  it('la unión suave rellena la junta (más volumen que la unión dura)', () => {
    const a = elipsoide([-0.3, 0, 0], [0.3, 0.3, 0.3]), b = elipsoide([0.3, 0, 0], [0.3, 0.3, 0.3]);
    expect(union(0.2, a, b)(0, 0.2, 0)).toBeLessThan(Math.min(a(0, 0.2, 0), b(0, 0.2, 0)));
  });
  it('proporciones chibi: cabeza grande sobre cuerpo chico, de pie en el piso, alto ≈ 2.3', () => {
    const caja = (n: keyof typeof PIEZAS) => {
      const m = mallar(PIEZAS[n].sdf, PIEZAS[n].min, PIEZAS[n].max, 0.04);
      const mn = [9, 9, 9], mx = [-9, -9, -9];
      for (let i = 0; i < m.pos.length; i++) { mn[i % 3] = Math.min(mn[i % 3]!, m.pos[i]!); mx[i % 3] = Math.max(mx[i % 3]!, m.pos[i]!); }
      // Ninguna pieza toca el borde de su rejilla (si no, saldría cortada).
      for (let c = 0; c < 3; c++) { expect(mn[c]).toBeGreaterThan(PIEZAS[n].min[c]! + 0.03); expect(mx[c]).toBeLessThan(PIEZAS[n].max[c]! - 0.03); }
      return { mn, mx };
    };
    const cab = caja('cabeza'), cue = caja('cuerpo'), pie = caja('pierna_d');
    caja('brazo_d'); caja('brazo_i'); caja('pierna_i');
    expect(cab.mx[0]! - cab.mn[0]!).toBeGreaterThan(1.6 * (cue.mx[0]! - cue.mn[0]!) * 0.85);
    expect(pie.mn[1]).toBeGreaterThan(-0.02);
    expect(pie.mn[1]).toBeLessThan(0.03);
    expect(cab.mx[1]).toBeGreaterThan(2.2);
    expect(cab.mx[1]).toBeLessThan(2.45);
  });
  it('colores: barriga y hocico crema, mejillas rosas, el resto blanco de oso polar', () => {
    const z = (x: number, y: number) => alFrente(PIEZAS.cabeza.sdf, x, y);
    const frente: V3 = [0, 0, 1];
    const hocico = colorVertice('cabeza', [0, 1.52, z(0, 1.52)], frente);
    const mejilla = colorVertice('cabeza', [0.43, 1.55, z(0.43, 1.55)], frente);
    const frente2 = colorVertice('cabeza', [0, 1.95, z(0, 1.95)], frente);
    const barriga = colorVertice('cuerpo', [0, 0.74, alFrente(PIEZAS.cuerpo.sdf, 0, 0.74)], frente);
    expect(hocico[2]).toBeLessThan(0.85); // crema: menos azul
    expect(barriga[2]).toBeLessThan(0.85);
    expect(mejilla[0] - mejilla[1]).toBeGreaterThan(0.2); // rosa
    expect(Math.min(...frente2)).toBeGreaterThan(0.9); // blanco
  });
});
