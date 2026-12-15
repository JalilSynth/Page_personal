import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { modelSrc, shotSrc, shotSrcset } from './shots3d';
import { parseHome } from '../scripts/visor3d';
import { projects } from './grupo-basalto';
import { items } from './cafecito-riquito';
import { spaces } from './clinica-alba';

const pub = (p: string) => `public${p}`;

describe('capturas 3D de las muestras', () => {
  it('arma rutas y srcset con los anchos de cada muestra', () => {
    expect(shotSrc('grupo-basalto', 'torre-sauce')).toBe('/samples/grupo-basalto/v1/torre-sauce-600.webp');
    expect(shotSrcset('cafecito-menu', 'moka')).toBe('/samples/cafecito-menu/v1/moka-400.webp 400w, /samples/cafecito-menu/v1/moka-800.webp 800w');
    expect(modelSrc('grupo-basalto', 'cielo-norte')).toBe('/models/grupo-basalto/v1/cielo-norte');
  });

  it('cada obra de Grupo Basalto tiene captura en ambos anchos y su modelo con texturas', () => {
    for (const p of projects) {
      for (const w of [600, 1200]) expect(existsSync(pub(shotSrc('grupo-basalto', p.slug, w))), `${p.slug}-${w}`).toBe(true);
      for (const ext of ['.glb', '-c.webp', '-n.webp', '-r.webp']) expect(existsSync(pub(modelSrc('grupo-basalto', p.slug) + ext)), `${p.slug}${ext}`).toBe(true);
    }
  });

  it('cada producto del menú del cafecito tiene captura y modelo (nunca un dibujo de relleno)', () => {
    for (const i of items) {
      for (const w of [400, 800]) expect(existsSync(pub(shotSrc('cafecito-menu', i.id, w))), `${i.id}-${w}`).toBe(true);
      for (const ext of ['.glb', '-c.webp', '-n.webp', '-r.webp']) expect(existsSync(pub(modelSrc('cafecito-menu', i.id) + ext)), `${i.id}${ext}`).toBe(true);
    }
  });

  it('los espacios y la fachada de Clínica Alba son capturas 3D', () => {
    for (const s of spaces) {
      expect(s.photo).toMatch(/^\/samples\/clinica-alba\/v\d+\/.+-520\.webp$/);
      expect(existsSync(pub(s.photo!))).toBe(true);
      expect(existsSync(pub(s.photo!.replace('-520.', '-1040.')))).toBe(true);
    }
    expect(existsSync(pub(shotSrc('clinica-alba', 'fachada', 1040)))).toBe(true);
  });
});

describe('vista inicial del visor', () => {
  it('lee theta,phi,zoom y los acota; si no hay, usa la de siempre', () => {
    expect(parseHome('-0.5,1.1,0.8')).toEqual({ theta: -0.5, phi: 1.1, zoom: 0.8 });
    expect(parseHome('0,9,9').phi).toBeLessThanOrEqual(1.5);
    expect(parseHome(undefined)).toEqual({ theta: -0.5, phi: 1.12, zoom: 1 });
    expect(parseHome('a,b,c')).toEqual({ theta: -0.5, phi: 1.12, zoom: 1 });
  });
});
