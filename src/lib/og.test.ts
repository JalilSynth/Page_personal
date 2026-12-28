import { describe, expect, it } from 'vitest';
import sharp from 'sharp';
import { LANGS, ui } from '../i18n/ui';
import { samples } from './samples';
import { OG_PAGES, ogCards, ogKey, ogSampleKey, ogUrl, firstClause } from './og';
import { fit, measure, renderCardSvg, upper, wrap, OG_W, OG_H, TITLE_W, SUB_W } from './og-render';
import { visualRuns } from './og-shape';
import { ogAssets } from './og-assets';

const featured = Object.fromEntries(LANGS.map((l) => [l, ['GridForecast', 'Sentinel-X']])) as Record<(typeof LANGS)[number], string[]>;
const cards = ogCards(featured);

describe('tarjetas OG: qué hay', () => {
  it('inicio y 7 páginas en cada idioma, más una por cada sitio de muestra', () => {
    const keys = [...LANGS.flatMap((l) => [l, ...OG_PAGES.map((p) => `${l}/${p}`)]), ...samples.map((s) => ogSampleKey(s.slug))];
    expect(Object.keys(cards).sort()).toEqual(keys.sort());
    expect(Object.keys(cards)).toHaveLength(LANGS.length * 8 + samples.length);
  });
  it('el inicio conserva el texto alternativo de siempre (nombre · titular)', () => {
    for (const l of LANGS) expect(cards[l]!.alt).toBe(`Jalil Muñoz Robles · ${ui[l]['home.subtitle']}`);
  });
  it('cada tarjeta trae etiqueta, título, subtítulo, pie y alt', () => {
    for (const [k, c] of Object.entries(cards)) {
      for (const v of [c.eyebrow, c.subtitle, c.footer, c.alt, ...[c.title].flat()]) expect(v.trim(), k).not.toBe('');
      expect(c.footer.startsWith('mrjalil.com'), k).toBe(true);
    }
  });
  it('los textos salen del sitio: rol, navegación y catálogo de muestras', () => {
    expect(cards['es/about']!.subtitle).toBe(ui.es['about.roles']);
    expect(cards['de/contact']!.title).toBe(ui.de['nav.contact']);
    expect(cards['en/projects']!.subtitle).toBe('GridForecast · Sentinel-X');
    expect(cards['es/samples/tierra-alta']!.subtitle).toBe(samples.find((s) => s.slug === 'tierra-alta')!.sector.es);
  });
  it('firstClause corta en el primer «:», «.» o «;»', () => {
    expect(firstClause('Sitios completos con marcas inventadas: funciones reales.')).toBe('Sitios completos con marcas inventadas');
    expect(firstClause('Una sola frase')).toBe('Una sola frase');
  });
});

describe('ogKey', () => {
  it.each([
    ['en', '/', 'en'],
    ['es', '/es/', 'es'],
    ['en', '/about', 'en/about'],
    ['de', '/de/projects/', 'de/projects'],
    ['es', '/es/quantum-ai/', 'es/quantum-ai'],
    ['fr', '/fr/activities/', 'fr/activities'],
    ['pt', '/pt/services/forecasting', 'pt/services'],
    ['es', '/es/contact', 'es/contact'],
    ['es', '/es/muestras', 'es/samples'],
    ['fr', '/fr/samples/', 'fr/samples'],
    ['en', '/now', 'en'],
    ['es', '/es/contact/sent', 'es'],
  ] as const)('%s %s → %s', (lang, path, key) => {
    expect(ogKey(lang, path)).toBe(key);
    expect(cards[ogKey(lang, path)]).toBeDefined();
  });
  it('URL pública', () => expect(ogUrl('es/samples/tierra-alta')).toBe('/og/v3/es/samples/tierra-alta.jpg'));
});

describe('dibujo', () => {
  const { fonts, colors } = ogAssets();
  it('mide y corta por palabras sin pasarse del ancho', () => {
    const lines = wrap(fonts.body, 'Físico, científico de datos e ingeniero de ML/IA', 32, 300);
    expect(lines.length).toBeGreaterThan(1);
    for (const l of lines) expect(measure(fonts.body, l, 32)).toBeLessThanOrEqual(300);
  });
  it('ningún título ni subtítulo se trunca en ninguna tarjeta', () => {
    for (const [k, c] of Object.entries(cards)) {
      const { fonts } = ogAssets(c.lang);
      const bare = (s: string) => s.replace(/\s+/g, '');
      const title = Array.isArray(c.title) ? c.title.map(upper) : upper(c.title);
      const T = fit(fonts.display, title, [112, 100, 88, 76, 64], TITLE_W, 2, 0.01);
      expect(bare(T.lines.join(' ')), k).toBe(bare([title].flat().join(' ')));
      for (const l of T.lines) expect(measure(fonts.display, l, T.size, 0.01), k).toBeLessThanOrEqual(TITLE_W);
      const S = fit(fonts.body, c.subtitle, [32, 28, 24], SUB_W, 3);
      expect(bare(S.lines.join(' ')), k).toBe(bare(c.subtitle));
    }
  });
  it('todas las letras existen en las fuentes de cada idioma (sin glifos vacíos)', () => {
    for (const [k, c] of Object.entries(cards)) {
      const { fonts } = ogAssets(c.lang);
      const check = (chain: typeof fonts.body, text: string) => {
        if (!Array.isArray(chain)) return expect(chain.covers(text), `${k}: ${text}`).toBe(true);
        for (const ch of new Set(text.replace(/\s/g, ''))) expect(chain.some((f) => f.glyphForCodePoint(ch.codePointAt(0)!).id !== 0), `${k}: ${ch}`).toBe(true);
      };
      check(fonts.display, upper([c.title].flat().join(' ')));
      check(fonts.body, `${upper(c.eyebrow)} ${c.subtitle} ${c.footer}`);
    }
  });
  it('árabe: lo latino y las cifras quedan en orden dentro del texto de derecha a izquierda', () => {
    expect(visualRuns('أمن Quantum + AI هنا', true).map((r) => r.text.trim())).toEqual(['هنا', 'Quantum + AI', 'أمن']);
    expect(visualRuns('abc', false)).toEqual([{ text: 'abc', rtl: false }]);
  });
  it('SVG con texto en trazos que sharp convierte en PNG de 1200×630', async () => {
    const svg = renderCardSvg(cards['es/projects']!, fonts, colors, ogAssets().scene);
    expect(svg).not.toContain('<text');
    const meta = await sharp(await sharp(Buffer.from(svg)).png().toBuffer()).metadata();
    expect([meta.width, meta.height, meta.format]).toEqual([OG_W, OG_H, 'png']);
  });
});
