import { describe, expect, it } from 'vitest';
import { faqJsonLd, inBand, llmsTxt, productJsonLd, products, techniques } from './tierra-alta';
import { heroSvg, productSvg, weaveSvg } from './tierra-alta-art';

describe('tierra-alta', () => {
  it('slugs unicos y precios enteros positivos', () => {
    expect(new Set(products.map((p) => p.slug)).size).toBe(products.length);
    expect(products.every((p) => Number.isInteger(p.price) && p.price > 0)).toBe(true);
  });
  it('las bandas de precio cubren cada producto exactamente una vez', () => {
    for (const p of products) expect((['lt500', '500-1000', 'gt1000'] as const).filter((b) => inBand(p.price, b))).toHaveLength(1);
    expect(techniques.length).toBeGreaterThan(3);
  });
  it('JSON-LD serializable con los campos clave', () => {
    const j = JSON.parse(JSON.stringify(productJsonLd(products[0]!, 'https://x.test')));
    expect(j.offers.priceCurrency).toBe('MXN');
    expect(JSON.parse(JSON.stringify(faqJsonLd())).mainEntity.length).toBeGreaterThan(5);
    expect(llmsTxt('https://x.test')).toContain('EJEMPLO');
  });
  it('SVG sin atributos style (CSP) ni recursos externos', () => {
    for (const p of products) { const s = productSvg(p); expect(s).not.toMatch(/style=|href=|url\(/); }
  });
  it('portada y patrón de telar sin style ni recursos externos; cada trazo del telar se puede dibujar', () => {
    for (const s of [heroSvg(), weaveSvg()]) expect(s).not.toMatch(/style=|href=|url\(/);
    expect(heroSvg()).toContain('data-pot');
    const w = weaveSvg();
    const draws = w.match(/class="draw"/g) ?? [];
    expect(draws.length).toBeGreaterThan(20);
    expect((w.match(/pathLength="1"/g) ?? []).length).toBe(draws.length);
    for (const c of ['#a8472a', '#4a5430', '#f6efe4', '#2b2118']) expect(w).toContain(c);
  });
});
