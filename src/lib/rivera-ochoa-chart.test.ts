import { describe, expect, it } from 'vitest';
import {
  CALC_INCLINA,
  CAMARA,
  HERO,
  HERO_VALORES,
  alturaEn,
  alturasEn,
  avanceHero,
  cajasMaqueta,
  camaraEn,
  easeOut,
  encuadreCalc,
  fovPara,
  heroBarras,
  luzCara,
  posterMaqueta,
  proyector,
  subida,
} from './rivera-ochoa-chart';

describe('maqueta del hero: acomodo', () => {
  it('seis barras centradas, la más alta llena maxH y solo la última va en el acento', () => {
    const b = heroBarras();
    expect(b).toHaveLength(HERO_VALORES.length);
    expect(b[0]!.x).toBeCloseTo(-b[b.length - 1]!.x, 10);
    expect(Math.max(...b.map((x) => x.h))).toBeCloseTo(HERO.maxH, 10);
    expect(b.filter((x) => x.acento)).toEqual([b[b.length - 1]]);
  });
  it('las alturas siguen a barRatios (proporción contra el mayor)', () => {
    const b = heroBarras([50, 100]);
    expect(b[0]!.h).toBeCloseTo(HERO.maxH / 2, 10);
  });
  it('las barras caben en el zócalo', () => {
    const b = heroBarras();
    expect(b[b.length - 1]!.x + HERO.barW / 2).toBeLessThan(HERO.plinto.w / 2);
    expect(HERO.barD).toBeLessThan(HERO.plinto.d);
  });
});

describe('maqueta del hero: scroll', () => {
  it('avance del hero recortado a 0–1 y 0 si el hero no mide', () => {
    expect(avanceHero(0, 800)).toBe(0);
    expect(avanceHero(320, 800)).toBeCloseTo(0.5, 10);
    expect(avanceHero(5000, 800)).toBe(1);
    expect(avanceHero(100, 0)).toBe(0);
  });
  it('las barras suben una tras otra: la primera va adelante y todas terminan en `fin`', () => {
    const n = HERO_VALORES.length;
    expect(subida(0, 0, n)).toBe(0);
    expect(subida(0.2, 0, n)).toBeGreaterThan(subida(0.2, n - 1, n));
    expect(subida(0.2, n - 1, n)).toBe(0);
    for (let i = 0; i < n; i++) expect(subida(HERO.fin, i, n)).toBe(1);
  });
  it('cada barra sube sin retroceder y arranca en la planta', () => {
    const n = 6;
    for (let i = 0; i < n; i++) {
      let prev = -1;
      for (let p = 0; p <= 1.0001; p += 0.02) {
        const h = alturaEn(2, p, i, n);
        expect(h).toBeGreaterThanOrEqual(prev - 1e-12);
        prev = h;
      }
      expect(alturaEn(2, 0, i, n)).toBeCloseTo(2 * HERO.pie, 10);
      expect(alturaEn(2, 1, i, n)).toBeCloseTo(2, 10);
    }
  });
  it('la cámara gira alrededor del punto de mira a radio y elevación constantes', () => {
    const a = camaraEn(0), b = camaraEn(1);
    const r = (c: ReturnType<typeof camaraEn>) => Math.hypot(c.pos[0] - c.mira[0], c.pos[1] - c.mira[1], c.pos[2] - c.mira[2]);
    expect(r(a)).toBeCloseTo(CAMARA.radio, 10);
    expect(r(b)).toBeCloseTo(CAMARA.radio, 10);
    expect(a.pos[1] - a.mira[1]).toBeCloseTo(b.pos[1] - b.mira[1], 10); // misma elevación
    expect(b.mira[1]).toBeGreaterThan(a.mira[1]); // la mira sube con las barras
    expect(a.pos[0]).not.toBeCloseTo(b.pos[0], 2);
    const giro = Math.abs(CAMARA.az1 - CAMARA.az0) * (180 / Math.PI);
    expect(giro).toBeGreaterThan(10);
    expect(giro).toBeLessThan(30); // despacio: menos de 30°
  });
});

describe('encuadre y proyección', () => {
  it('fovPara: igual al del póster si el lienzo es más ancho; más abierto si es más angosto (meet)', () => {
    expect(fovPara(CAMARA.aspecto)).toBeCloseTo(CAMARA.fov, 10);
    expect(fovPara(2.5)).toBe(CAMARA.fov);
    expect(fovPara(0.8)).toBeGreaterThan(CAMARA.fov);
    // mismo campo horizontal que el póster
    const h = (fov: number, asp: number) => Math.tan((fov * Math.PI) / 360) * asp;
    expect(h(fovPara(0.8), 0.8)).toBeCloseTo(h(CAMARA.fov, CAMARA.aspecto), 10);
    expect(fovPara(0)).toBe(CAMARA.fov);
  });
  it('el punto de mira cae al centro del lienzo y lo de arriba queda más arriba', () => {
    const c = camaraEn(1);
    const pr = proyector(c.pos, c.mira, CAMARA.fov, 960, 720);
    const [x, y, z] = pr(c.mira);
    expect(x).toBeCloseTo(480, 6);
    expect(y).toBeCloseTo(360, 6);
    expect(z).toBeGreaterThan(0);
    expect(pr([0, 2, 0])[1]).toBeLessThan(pr([0, 0, 0])[1]);
  });
  it('toda la maqueta final cabe en el póster', () => {
    const c = camaraEn(1);
    const pr = proyector(c.pos, c.mira, CAMARA.fov, 960, 720);
    for (const k of cajasMaqueta(1)) {
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
        const [x, y] = pr([k.x + (sx * k.w) / 2, k.y + (sy * k.h) / 2, k.z + (sz * k.d) / 2]);
        expect(x).toBeGreaterThan(0); expect(x).toBeLessThan(960);
        expect(y).toBeGreaterThan(0); expect(y).toBeLessThan(720);
      }
    }
  });
  it('la tapa recibe más luz que los costados', () => {
    expect(luzCara([0, 1, 0])).toBeGreaterThan(luzCara([0, 0, 1]));
    expect(luzCara([0, 0, 1])).toBeGreaterThan(luzCara([1, 0, 0]));
  });
});

describe('póster SVG', () => {
  const svg = posterMaqueta();
  it('decorativo, sin style (CSP), con ids prefijados y meet', () => {
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg).toContain('aria-hidden="true"');
    expect(svg).toContain('preserveAspectRatio="xMidYMid meet"');
    expect(svg).not.toMatch(/style=/);
    for (const m of svg.matchAll(/ id="([^"]+)"/g)) expect(m[1]).toMatch(/^ro3-/);
  });
  it('sin valores inválidos y con al menos dos caras por barra', () => {
    expect(svg).not.toMatch(/NaN|Infinity/);
    expect(svg.match(/<path /g)!.length).toBeGreaterThan(HERO_VALORES.length * 2);
  });
});

describe('calculadora 3D', () => {
  it('encuadre ortográfico: la pista completa cabe y una barra entera llega arriba', () => {
    const e = encuadreCalc(112, 30);
    expect(e.top - e.bottom).toBeCloseTo(112, 10);
    // arista trasera de la tapa de una barra completa = borde superior
    expect(e.alto1 * Math.cos(CALC_INCLINA) + 15 * Math.sin(CALC_INCLINA)).toBeCloseTo(e.top, 10);
    expect(encuadreCalc(5, 100).alto1).toBe(0);
  });
  it('transición corta: arranca en `desde`, termina en `hasta` y no se pasa', () => {
    expect(alturasEn([0, 0.5], [1, 0.2], 0)).toEqual([0, 0.5]);
    expect(alturasEn([0, 0.5], [1, 0.2], 1)).toEqual([1, 0.2]);
    const mid = alturasEn([0], [1], 0.5)[0]!;
    expect(mid).toBeGreaterThan(0.5); // salida suave: más de la mitad a medio tiempo
    expect(mid).toBeLessThan(1);
    expect(alturasEn([], [0.3], 1)).toEqual([0.3]);
    expect(easeOut(2)).toBe(1);
  });
});
