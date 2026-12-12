import { describe, expect, it } from 'vitest';
import { inSitemap } from './sitemap-filter';

describe('inSitemap', () => {
  it('deja fuera las páginas noindex (resultado del formulario y 404) en todos los idiomas', () => {
    for (const p of ['/contact/sent/', '/contact/error/', '/es/contact/sent/', '/de/contact/error', '/pt/404/', '/404']) {
      expect(inSitemap(`https://mrjalil.com${p}`), p).toBe(false);
    }
  });
  it('conserva las páginas indexables', () => {
    for (const p of ['/', '/about/', '/es/contact/', '/projects/', '/es/muestras/', '/services/forecasting/', '/credits/']) {
      expect(inSitemap(`https://mrjalil.com${p}`), p).toBe(true);
    }
  });
});
