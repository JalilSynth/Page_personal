import { existsSync } from 'node:fs';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { ALTURAS, CUERPO, FILA, FPS, FRENTE, GIROS, REJILLA, escala, escondida, estiraCaida, guardaEscondida, haciaDonde, igual, paso, poseMirada, vistaPara, zonaPara, type Mirada } from './helyx';
import { GESTOS, HOJAS } from './helyx-hojas';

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

describe('atrapar el cursor', () => {
  it('usa la pata de ese lado y la altura del cursor', () => {
    expect(zonaPara(40, 80)).toEqual({ lado: 'izq', altura: 'alta' });
    expect(zonaPara(40, 125)).toEqual({ lado: 'izq', altura: 'media' });
    expect(zonaPara(40, 170)).toEqual({ lado: 'izq', altura: 'baja' });
    expect(zonaPara(150, 80)).toEqual({ lado: 'der', altura: 'alta' });
    expect(zonaPara(150, 125)).toEqual({ lado: 'der', altura: 'media' });
    expect(zonaPara(150, 170)).toEqual({ lado: 'der', altura: 'baja' });
  });
  it('lejos solo lo mira', () => {
    expect(zonaPara(-60, 120)).toBeNull();
    expect(zonaPara(100, 10)).toBeNull();
  });
  it('no brinca entre dos zonas cuando el cursor tiembla en la frontera', () => {
    for (const [x, y] of [[96, 80], [40, 106], [40, 148]] as const) {
      let z = zonaPara(x - 1, y - 1)!;
      const primera = z;
      for (let i = 0; i < 40; i++) { z = zonaPara(x + (i % 2 ? 4 : -4), y + (i % 2 ? 4 : -4), z)!; expect(z).toEqual(primera); }
    }
  });
  it('hay una hoja para cada una y empieza y acaba sentada', () => {
    for (const l of ['izq', 'der'] as const) for (const a of ['baja', 'media', 'alta'] as const) {
      const h = HOJAS[`atrapa-${l}-${a}`];
      expect(h.seq[0]).toBe(0);
      expect(h.seq.at(-1)).toBe(0);
    }
  });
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
    expect(existsSync(`public/helyx/v3/${n}.webp`), n).toBe(true);
    expect(h.x + h.w, n).toBeLessThanOrEqual(REJILLA);
    expect(h.y + h.h, n).toBeLessThanOrEqual(REJILLA);
    if ('hold' in h) expect(h.hold[1], n).toBeLessThanOrEqual(h.seq.length);
  }
});

it('ninguna hoja trae un color fuera de su paleta ni orillas a medio borrar', async () => {
  const paleta = new Set(['0,0,0', '29,24,32', '41,40,50', '52,55,67', '67,70,82', '88,91,102', '253,237,213', '255,247,233', '242,211,179', '227,195,162', '204,165,130', '158,124,100', '128,128,128', '255,255,255', '110,17,28', '200,74,84', '250,130,132']);
  for (const n of Object.keys(HOJAS)) {
    const { data } = await sharp(`public/helyx/v3/${n}.webp`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const mal = new Set<string>();
    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3]!;
      if (a === 0) continue;
      const c = `${data[i]},${data[i + 1]},${data[i + 2]}`;
      if (a !== 255 || !paleta.has(c)) mal.add(`${c},${a}`);
    }
    expect([...mal], n).toEqual([]);
  }
});

it('la cola descansa entre gestos y la siesta sabe por dónde levantarse', () => {
  const c = HOJAS.cola.seq;
  for (const [ini, fin] of Object.values(GESTOS)) { expect(c[ini]).toBe(c[0]); expect(c[fin - 1]).toBe(c[0]); }
  expect(HOJAS.aire.seq).toHaveLength(72); // 6 s por respiro a 12 poses por segundo
  const { seq, sal } = HOJAS.dormir;
  expect(sal).toHaveLength(seq.length);
  for (let i = 0; i < seq.length; i++) { // despertarla nunca regresa ni se queda dando vueltas
    let k = i, n = 0;
    while (k < seq.length) { expect(sal[k]!).toBeGreaterThanOrEqual(k); k = sal[k]! + 1; n++; }
    expect(n / FPS).toBeLessThan(3);
  }
});
