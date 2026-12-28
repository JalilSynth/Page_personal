import { describe, expect, it } from 'vitest';
import { approachStep, fill, isDoubleTap, isTap, knobOffset, look, megabytes, nextSpeed, percent, pickTapTarget, pickTarget, roomName, stickVector } from './inmuebles-visor';
import { service } from './jsonld';
import { inmuebles } from '../i18n/inmuebles';
import { LANGS } from '../i18n/ui';

describe('velocidad', () => {
  it('Shift cicla x1 → x2 → x4 → x1', () => {
    expect([nextSpeed(1), nextSpeed(2), nextSpeed(4)]).toEqual([2, 4, 1]);
  });
});

describe('textos', () => {
  it('fill reemplaza claves y deja las que faltan', () => {
    expect(fill('Encender {lamp} · {room}', { lamp: 'lámpara', room: 'Sala' })).toBe('Encender lámpara · Sala');
    expect(fill('{a} y {b}', { a: 1 })).toBe('1 y {b}');
  });
  it('roomName traduce el prefijo y conserva número y área', () => {
    const en = inmuebles.en.viewer.rooms_;
    expect(roomName('Recámara 1 (16 m²)', en)).toBe('Bedroom 1 (16 m²)');
    expect(roomName('Sala comedor (37 m²)', en)).toBe('Living-dining room (37 m²)');
    expect(roomName('Baño (5 m²)', inmuebles.de.viewer.rooms_)).toBe('Bad (5 m²)');
    expect(roomName('Baño (5 m²)', inmuebles.ar.viewer.rooms_)).toMatch(/\(5 م²\)$/);
    expect(roomName('Estudio (9 m²)', en)).toBe('Estudio (9 m²)');
    expect(roomName('Cocinas', en)).toBe('Cocinas');
  });
  it('megabytes y percent', () => {
    expect(megabytes(3 * 1048576, 'es-MX')).toBe('3.0');
    expect(megabytes(1572864, 'de-DE')).toBe('1,5');
    expect(percent(50, 200)).toBe(25);
    expect(percent(300, 200)).toBe(100);
    expect(percent(10, 0)).toBe(0);
  });
});

describe('joystick', () => {
  it('zona muerta: apoyar el dedo no mueve', () => {
    expect(stickVector(3, 3, 64)).toEqual({ x: 0, y: 0, mag: 0 });
  });
  it('dedo arriba = adelante, a la derecha = derecha, limitado a 1', () => {
    const up = stickVector(0, -200, 64);
    expect(up.y).toBeCloseTo(1);
    expect(up.x).toBeCloseTo(0);
    expect(up.mag).toBe(1);
    const right = stickVector(64, 0, 64);
    expect(right.x).toBeCloseTo(1);
    const half = stickVector(0, -32, 64);
    expect(half.mag).toBeGreaterThan(0.3);
    expect(half.mag).toBeLessThan(0.5);
  });
  it('el pomo no sale de la base', () => {
    expect(knobOffset(10, 0, 64)).toEqual([10, 0]);
    const [x, y] = knobOffset(300, 400, 50);
    expect(Math.hypot(x, y)).toBeCloseTo(50);
  });
  it('radio 0 no divide entre cero', () => {
    expect(stickVector(10, 10, 0).mag).toBe(0);
  });
});

describe('mirar', () => {
  it('arrastrar a la derecha gira a la derecha (yaw baja) y el pitch se limita', () => {
    const r = look(0, 0, 100, 0, 0.01);
    expect(r.yaw).toBeCloseTo(-1);
    const up = look(0, 0, 0, -10000, 0.01);
    expect(up.pitch).toBeLessThan(Math.PI / 2);
    expect(up.pitch).toBeGreaterThan(1.4);
  });
});

describe('objetivo (E)', () => {
  const cam = [0, 1.5, 0] as const;
  const view = [0, 0, -1] as const;
  it('elige el más cercano y de frente dentro de 1.6 m', () => {
    const items = [[0, 1.5, -1.2], [0, 1.5, -0.8], [0, 1.5, 1]] as const;
    expect(pickTarget(cam, view, items)).toBe(1);
  });
  it('ignora lo lejano o fuera de la vista', () => {
    expect(pickTarget(cam, view, [[0, 1.5, -3], [1.2, 1.5, -0.2]])).toBe(-1);
  });
});

describe('JSON-LD Service', () => {
  it('sin offers, con proveedor y página', () => {
    const s = service({ url: 'https://mrjalil.com/es/services/inmuebles-dinamicos', name: 'Inmuebles dinámicos', description: 'd', serviceType: 't', inLanguage: 'es', audience: ['Arquitectos'] });
    expect(s['@type']).toBe('Service');
    expect(s['@id']).toBe('https://mrjalil.com/es/services/inmuebles-dinamicos#service');
    expect(s.provider).toEqual({ '@id': 'https://mrjalil.com/#person' });
    expect(s.mainEntityOfPage).toEqual({ '@id': 'https://mrjalil.com/es/services/inmuebles-dinamicos#webpage' });
    expect(s.audience).toEqual([{ '@type': 'Audience', audienceType: 'Arquitectos' }]);
    expect('offers' in s).toBe(false);
  });
});

/** Hojas de un objeto: ruta → texto. */
function leaves(node: unknown, path = ''): [string, string][] {
  if (typeof node === 'string') return [[path, node]];
  if (Array.isArray(node)) return node.flatMap((n, i) => leaves(n, `${path}[${i}]`));
  if (node && typeof node === 'object') return Object.entries(node).flatMap(([k, v]) => leaves(v, path ? `${path}.${k}` : k));
  return [];
}

describe('textos en todos los idiomas', () => {
  const shape = leaves(inmuebles.es).map(([p]) => p);
  for (const lang of LANGS.filter((l) => l !== 'es')) {
    it(`${lang}: misma forma que el español y sin cadenas vacías`, () => {
      const ls = leaves(inmuebles[lang]);
      expect(ls.map(([p]) => p)).toEqual(shape);
      expect(ls.filter(([, v]) => !v.trim()).map(([p]) => p)).toEqual([]);
    });
  }
  it('ningún precio, cliente ni cifra de resultados inventada', () => {
    for (const lang of LANGS) {
      const all = leaves(inmuebles[lang]).map(([, v]) => v).join('\n');
      expect(all).not.toMatch(/\$|USD|MXN|€|%/);
    }
  });
  it('alemán con «Sie», nunca «du»', () => {
    const du = /\b(du|dich|dir|dein|deine|deinen|deinem|deiner|euch|euer)\b/;
    expect(leaves(inmuebles.de).filter(([, v]) => du.test(v)).map(([p]) => p)).toEqual([]);
  });
  it('francés: espacio fino antes de ; : ! ?', () => {
    const bad = leaves(inmuebles.fr).filter(([, v]) => /[^\s  \d][;:!?](\s|$)/.test(v) && !/https?:/.test(v)).map(([p, v]) => `${p}: ${v.slice(0, 50)}`);
    expect(bad).toEqual([]);
  });
});

describe('doble toque', () => {
  it('un toque es corto y casi sin movimiento', () => {
    expect(isTap(4, 120)).toBe(true);
    expect(isTap(30, 120)).toBe(false);
    expect(isTap(2, 800)).toBe(false);
  });
  it('dos toques cercanos y seguidos son doble toque', () => {
    const a = { x: 100, y: 200, t: 1000 };
    expect(isDoubleTap(null, a)).toBe(false);
    expect(isDoubleTap(a, { x: 110, y: 205, t: 1250 })).toBe(true);
    expect(isDoubleTap(a, { x: 110, y: 205, t: 1500 })).toBe(false);
    expect(isDoubleTap(a, { x: 220, y: 200, t: 1200 })).toBe(false);
  });
  it('acciona lo más cercano al dedo o al punto tocado, nunca algo tapado o lejano', () => {
    const tap: [number, number] = [200, 300];
    expect(pickTapTarget([
      { screen: [210, 300], dist: 3, hitDist: 2, occluded: false },
      { screen: [400, 300], dist: 3, hitDist: 0.3, occluded: false },
    ], tap)).toBe(0);
    // Una puerta grande: el dedo cae lejos de su centro en pantalla, pero sobre la hoja misma.
    expect(pickTapTarget([
      { screen: [210, 300], dist: 3, hitDist: 2, occluded: false },
      { screen: [400, 300], dist: 3, hitDist: 0.05, occluded: false },
    ], tap)).toBe(1);
    expect(pickTapTarget([{ screen: [205, 300], dist: 3, hitDist: 5, occluded: true }], tap)).toBe(-1);
    expect(pickTapTarget([{ screen: [205, 300], dist: 9, hitDist: 5, occluded: false }], tap)).toBe(-1);
    expect(pickTapTarget([{ screen: null, dist: 3, hitDist: 5, occluded: false }], tap)).toBe(-1);
  });
  it('el avance frena al llegar y no se pasa del destino', () => {
    expect(approachStep(0.05, 0.016, 1)).toBeLessThanOrEqual(0.05);
    expect(approachStep(5, 0.016, 1)).toBeCloseTo(3.2 * 0.016);
    expect(approachStep(5, 0.016, 2)).toBeGreaterThan(approachStep(5, 0.016, 1));
  });
});
