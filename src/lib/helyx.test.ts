import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ALTURAS, CUERPO, FILA, FRENTE, GIROS, REJILLA, escala, escondida, estiraCaida, guardaEscondida, haciaDonde, igual, paso, poseMirada, vistaPara, zarpazoHacia, type Mirada } from './helyx';
import { HOJAS } from './helyx-hojas';

describe('mirada', () => {
  it('mira hacia el cursor en cada dirección', () => {
    expect(haciaDonde(-900, 0)).toEqual({ g: 0, a: 2 });
    expect(haciaDonde(900, 0)).toEqual({ g: 6, a: 2 });
    expect(haciaDonde(0, -900)).toEqual({ g: 3, a: 0 });
    expect(haciaDonde(0, 900)).toEqual({ g: 3, a: 4 });
    const d = haciaDonde(-700, -700);
    expect(d.g).toBeLessThan(3);
    expect(d.a).toBeLessThan(2);
  });
  it('con el cursor encima mira de frente', () => {
    expect(haciaDonde(0, 0)).toEqual(FRENTE);
    expect(haciaDonde(12, -8)).toEqual(FRENTE);
  });
  it('siempre cae dentro de la hoja', () => {
    for (let k = 0; k < 360; k += 5) {
      for (const r of [5, 60, 240, 3000]) {
        const m = haciaDonde(Math.cos(k) * r, Math.sin(k) * r);
        expect(m.g).toBeGreaterThanOrEqual(0);
        expect(m.g).toBeLessThan(GIROS);
        expect(m.a).toBeGreaterThanOrEqual(0);
        expect(m.a).toBeLessThan(ALTURAS);
      }
    }
  });
  it('gira de casilla en casilla hasta llegar', () => {
    let m: Mirada = { g: 0, a: 0 };
    let n = 0;
    while (!igual(m, { g: 6, a: 4 })) { const s = paso(m, { g: 6, a: 4 }); expect(Math.abs(s.g - m.g)).toBeLessThanOrEqual(1); m = s; n++; }
    expect(n).toBe(6);
    expect(poseMirada(FRENTE)).toBe(17);
  });
});

it('el zarpazo sale del lado del cursor: la pata crema a la izquierda y la negra a la derecha', () => {
  expect(zarpazoHacia(-80, 10)).toBe('zarpa-izquierda');
  expect(zarpazoHacia(-20, -60)).toBe('zarpa-arriba-izquierda');
  expect(zarpazoHacia(60, 0)).toBe('zarpa-derecha');
  expect(zarpazoHacia(10, -60)).toBe('zarpa-arriba-derecha');
});

describe('no estorba', () => {
  const s = { tapa: false, tapaOrejas: false, tapaFoco: false, moviendo: false, jugando: false };
  it('sentada solo si no tapa nada o si están jugando con ella', () => {
    expect(vistaPara(s)).toBe('entera');
    expect(vistaPara({ ...s, tapa: true })).toBe('orejas');
    expect(vistaPara({ ...s, tapa: true, tapaOrejas: true })).toBe('fuera');
    expect(vistaPara({ ...s, tapa: true, tapaOrejas: true, moviendo: true })).toBe('asomada');
    expect(vistaPara({ ...s, tapa: true, jugando: true })).toBe('entera');
  });
  it('lo que tiene el foco del teclado manda sobre todo', () => {
    expect(vistaPara({ tapa: true, tapaOrejas: false, tapaFoco: true, moviendo: true, jugando: true })).toBe('fuera');
  });
  it('fuera no deja ver ni las orejas; asomada enseña los dos ojos', () => {
    expect(FILA.fuera).toBeLessThan(CUERPO.y0);
    expect(FILA.asomada).toBeGreaterThan(122);
  });
  it('cabe en el margen de la página en pantallas anchas', () => {
    expect(escala(1920)).toBe(1);
    expect(escala(1440)).toBe(1);
    expect(escala(1366) * 134).toBeLessThanOrEqual((1366 - 1152) / 2 + 0.01);
    expect(escala(390)).toBeLessThan(0.75);
  });
  it('se queda escondida, y sin almacenamiento no truena', () => {
    const m = new Map<string, string>();
    const st = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
    expect(escondida(st)).toBe(false);
    guardaEscondida(st, true);
    expect(escondida(st)).toBe(true);
    guardaEscondida(st, false);
    expect(escondida(st)).toBe(false);
    const roto = { getItem: () => { throw new Error('no'); }, setItem: () => { throw new Error('no'); }, removeItem: () => { throw new Error('no'); } };
    expect(escondida(roto)).toBe(false);
    expect(() => guardaEscondida(roto, true)).not.toThrow();
    expect(escondida(null)).toBe(false);
  });
});

it('cae desde fuera de la ventana y termina en su lugar', () => {
  for (const [alto, s] of [[1080, 1], [664, 0.7], [200, 1]] as const) expect(300 * s * estiraCaida(alto, s)).toBeGreaterThanOrEqual(alto);
  expect(HOJAS['entra-arriba'].d).toHaveLength(HOJAS['entra-arriba'].seq.length);
  expect(HOJAS['entra-arriba'].d.at(-1)).toEqual([0, 0]);
});

it('cada hoja existe, cabe en la rejilla y su sostén está dentro de la acción', () => {
  for (const [n, h] of Object.entries(HOJAS)) {
    expect(existsSync(`public/helyx/v1/${n}.webp`), n).toBe(true);
    expect(h.x + h.w, n).toBeLessThanOrEqual(REJILLA);
    expect(h.y + h.h, n).toBeLessThanOrEqual(REJILLA);
    if ('hold' in h) expect(h.hold[1], n).toBeLessThanOrEqual(h.seq.length);
  }
});
