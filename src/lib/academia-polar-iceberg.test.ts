import { describe, expect, it } from 'vitest';
import {
  CIMA, ENTRE, HITOS, LADOS, PERFIL, TONOS, auroraCintas, camaraRuta, centroCara, cieloEstrellas, estrellaEncendida, estrellaPrisma,
  estrellasRuta, fovPara, icebergCaras, normalCara, opacidadAurora, posterSvg, proyectar, puntoRuta, radioEn, tuboRuta,
} from './academia-polar-iceberg';

describe('iceberg low-poly', () => {
  const caras = icebergCaras();
  it('tiene las caras esperadas (bandas entre anillos, fondo y cima)', () => {
    expect(caras).toHaveLength((PERFIL.length - 1) * LADOS * 2 + LADOS * 2);
  });
  it('es determinista con la misma semilla y cambia con otra', () => {
    expect(icebergCaras(7)).toEqual(icebergCaras(7));
    expect(icebergCaras(8)).not.toEqual(icebergCaras(7));
  });
  it('todas las caras miran hacia afuera y no son degeneradas', () => {
    for (const c of caras) {
      const n = normalCara(c);
      expect(Math.hypot(...n)).toBeCloseTo(1, 5);
      const m = centroCara(c);
      expect(n[0] * m[0] + n[1] * (m[1] - 0.3) + n[2] * m[2]).toBeGreaterThan(0);
    }
  });
  it('hielo blanco arriba y azul hondo bajo el agua', () => {
    const alta = caras.find((c) => centroCara(c)[1] > 1.6)!;
    const honda = caras.find((c) => centroCara(c)[1] < -0.3)!;
    expect(alta.color).toBe(TONOS.hielo);
    expect(honda.color).toBe(TONOS.hieloHondo);
  });
  it('el radio del perfil es 0 fuera del iceberg y máximo cerca del agua', () => {
    expect(radioEn(-5)).toBe(0);
    expect(radioEn(CIMA[1])).toBe(0);
    expect(radioEn(0.1)).toBeGreaterThan(radioEn(1.5));
  });
});

describe('camino de estrellas', () => {
  const estrellas = estrellasRuta();
  it('4 hitos grandes y ENTRE chicas entre cada par, en orden', () => {
    expect(estrellas.filter((e) => e.grande).map((e) => e.t)).toEqual([...HITOS]);
    expect(estrellas).toHaveLength(HITOS.length + (HITOS.length - 1) * ENTRE);
    for (let i = 1; i < estrellas.length; i++) expect(estrellas[i]!.t).toBeGreaterThan(estrellas[i - 1]!.t);
  });
  it('se encienden en orden con el avance', () => {
    expect(estrellas.filter((e) => estrellaEncendida(0, e.t))).toHaveLength(1);
    expect(estrellas.filter((e) => estrellaEncendida(1 / 3, e.t)).filter((e) => e.grande)).toHaveLength(2);
    expect(estrellas.every((e) => estrellaEncendida(1, e.t))).toBe(true);
  });
  it('el camino sube, va por fuera del hielo y termina sobre la cima', () => {
    for (let i = 0; i < 40; i++) {
      const t = i / 40;
      const p = puntoRuta(t);
      expect(p[1]).toBeGreaterThan(puntoRuta(Math.max(0, t - 0.01))[1] - 1e-9);
      if (t < 0.75) expect(Math.hypot(p[0], p[2])).toBeGreaterThan(radioEn(p[1]) + 0.2);
    }
    const meta = puntoRuta(1);
    expect(meta[1]).toBeGreaterThan(CIMA[1]);
    expect(Math.hypot(meta[0] - CIMA[0], meta[2] - CIMA[2])).toBeLessThan(1e-6);
  });
  it('el tubo del camino: anillos en orden de avance, normales unitarias e índices válidos', () => {
    const t = tuboRuta(30, 0.02, 6);
    expect(t.posiciones).toHaveLength(31 * 6 * 3);
    expect(t.indices).toHaveLength(30 * 6 * 6);
    expect(Math.max(...t.indices)).toBe(31 * 6 - 1);
    for (let i = 0; i < t.normales.length; i += 3) expect(Math.hypot(t.normales[i]!, t.normales[i + 1]!, t.normales[i + 2]!)).toBeCloseTo(1, 5);
    // Cada vértice del anillo i está a «radio» del punto del camino en i / 30.
    const c = puntoRuta(10 / 30), v = t.posiciones.slice(10 * 18, 10 * 18 + 3);
    expect(Math.hypot(v[0]! - c[0], v[1]! - c[1], v[2]! - c[2])).toBeCloseTo(0.02, 6);
    expect(t.posiciones.every(Number.isFinite)).toBe(true);
  });
  it('la estrella inflada tiene 20 caras', () => {
    expect(estrellaPrisma(1, 0.5, 0.3)).toHaveLength(20 * 9);
  });
});

describe('cámara, cielo y póster', () => {
  it('la cámara orbita y sube con el avance', () => {
    const a = camaraRuta(0, 0.8), b = camaraRuta(1, 0.8);
    expect(b.pos[1]).toBeGreaterThan(a.pos[1]);
    expect(Math.atan2(a.pos[2], a.pos[0])).not.toBeCloseTo(Math.atan2(b.pos[2], b.pos[0]), 1);
    expect(fovPara(0.8)).toBeGreaterThan(fovPara(1.6));
  });
  it('en el encuadre final el iceberg y la meta quedan dentro del lienzo', () => {
    for (const asp of [0.8, 1.6]) {
      const cam = camaraRuta(1, asp);
      const H = 400 / asp;
      for (const p of [puntoRuta(1), puntoRuta(0), CIMA]) {
        const q = proyectar(p, cam, 400, H);
        expect(q.z).toBeGreaterThan(0);
        expect(q.x).toBeGreaterThan(0);
        expect(q.x).toBeLessThan(400);
        expect(q.y).toBeGreaterThan(0);
        expect(q.y).toBeLessThan(H);
      }
    }
  });
  it('proyecta el objetivo de la cámara al centro', () => {
    const cam = camaraRuta(0.5, 1.6);
    const q = proyectar(cam.target, cam, 320, 200);
    expect(q.x).toBeCloseTo(160, 5);
    expect(q.y).toBeCloseTo(100, 5);
  });
  it('las estrellas del cielo están arriba del horizonte y la aurora se desvanece', () => {
    expect(cieloEstrellas().every((s) => s[1] > 0)).toBe(true);
    expect(auroraCintas()).toHaveLength(2);
    expect(opacidadAurora(0.5, 0)).toBeCloseTo(1);
    expect(opacidadAurora(0, 0)).toBeCloseTo(0);
    expect(opacidadAurora(0.5, 1)).toBe(0);
  });
  it('el póster es un SVG con nombre accesible, solo colores de la paleta y las estrellas encendidas', () => {
    const svg = posterSvg(0.8, 'Iceberg de prueba');
    expect(svg.startsWith('<svg viewBox="0 0 400 500"')).toBe(true);
    expect(svg).toContain('role="img" aria-label="Iceberg de prueba"');
    expect(svg).not.toContain('style=');
    expect(svg).not.toMatch(/NaN|Infinity/);
    expect(svg.match(new RegExp(`fill="${TONOS.amarillo}"`, 'g'))!.length).toBe(estrellasRuta().length);
    expect(posterSvg(1.6, 'x')).toContain('viewBox="0 0 400 250"');
  });
});
