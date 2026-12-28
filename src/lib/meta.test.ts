import { describe, expect, it } from 'vitest';
import { LANGS, ui } from '../i18n/ui';
import { PAGE_LEADS, pageDescription, type FixedPage } from './meta';

const pages = Object.keys(PAGE_LEADS) as FixedPage[];

describe.each(LANGS)('pageDescription (%s)', (lang) => {
  const all = pages.map((p) => pageDescription(lang, p));
  it('cada página fija tiene la suya, distinta de la del inicio', () => {
    expect(new Set([...all, ui[lang]['meta.description']]).size).toBe(pages.length + 1);
  });
  it('lleva el nombre completo y el rol del idioma', () => {
    for (const d of all) {
      expect(d.startsWith(`Jalil Muñoz Robles · ${ui[lang]['meta.role']}. `)).toBe(true);
    }
  });
  it('largo útil para buscadores (50–260 caracteres; Google corta hacia 155, pero lo importante va al inicio)', () => {
    for (const d of all) {
      // Un ideograma dice lo que dos o tres letras: en chino y japonés basta con menos.
      expect(d.length).toBeGreaterThanOrEqual(lang === 'zh' || lang === 'ja' ? 40 : 50);
      expect(d.length).toBeLessThanOrEqual(260);
    }
  });
});
