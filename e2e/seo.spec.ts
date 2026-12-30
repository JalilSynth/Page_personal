/**
 * SEO de nombre propio y visibilidad en LLMs (plan docs/plans/2026-12-04-seo-persona.md):
 * títulos, JSON-LD (Person / WebSite / WebPage), og:image y twitter:card en todos los idiomas,
 * Sobre mí con el nombre en el H1, robots.txt, llms.txt y sitemap con lastmod.
 */
import { expect, test, type Page } from '@playwright/test';
import { htmlLang } from '../src/i18n/bundle';
import { LANGS, ui, type Lang } from '../src/i18n/ui';
import { samples } from '../src/lib/samples';

const CITY: Record<Lang, string> = { en: 'Mexico City', es: 'Ciudad de México', pt: 'Cidade do México', fr: 'Mexico', de: 'Mexiko-Stadt', zh: '墨西哥城', ja: 'メキシコシティ', ar: 'مكسيكو', hi: 'मेक्सिको सिटी', id: 'Mexico City', ru: 'Мехико' };
const pre = (l: Lang) => (l === 'en' ? '' : `/${l}`);
type Node = { '@type': string; '@id': string; [k: string]: unknown };
const graphOf = async (page: Page) => {
  const scripts = page.locator('script[type="application/ld+json"]');
  await expect(scripts).toHaveCount(1);
  return JSON.parse((await scripts.textContent()) ?? '{}')['@graph'] as Node[];
};
const meta = (page: Page, sel: string) => page.locator(sel).getAttribute('content');

for (const lang of LANGS) {
  test(`${lang}: inicio con nombre y titular en el título; JSON-LD de la persona`, async ({ page, request }) => {
    await page.goto(`${pre(lang)}/`);
    await expect(page).toHaveTitle(ui[lang]['meta.title']);
    const g = await graphOf(page);
    expect(g.map((n) => n['@type'])).toEqual(['Person', 'WebSite', 'WebPage']);
    const [person, site, web] = g as [Node, Node, Node];
    expect(person['@id']).toBe('https://mrjalil.com/#person');
    expect(person.jobTitle).toBe(ui[lang]['meta.role']);
    expect(person.description).toBe(ui[lang]['meta.description']);
    expect(site.inLanguage).toEqual(LANGS.map((l) => htmlLang[l]));
    expect(web.inLanguage).toBe(htmlLang[lang]);
    expect(web.mainEntity).toEqual({ '@id': 'https://mrjalil.com/#person' });

    // tarjeta para redes: propia del idioma, 1200×630, JPEG servido (v2, foto de la escena)
    const img = await meta(page, 'meta[property="og:image"]');
    expect(img).toBe(`https://mrjalil.com/og/v4/${lang}.jpg`);
    expect(await meta(page, 'meta[name="twitter:card"]')).toBe('summary_large_image');
    expect(await meta(page, 'meta[name="twitter:image"]')).toBe(img);
    expect(await meta(page, 'meta[property="og:image:alt"]')).toBe(`Jalil Muñoz Robles · ${ui[lang]['home.subtitle']}`);
    expect(await jpgSize(request, img!)).toEqual([1200, 630]);
    expect(await meta(page, 'meta[property="og:image:type"]')).toBe('image/jpeg');
  });

  test(`${lang}: Sobre mí es ProfilePage, con el nombre en el H1 y los datos en texto plano`, async ({ page }) => {
    await page.goto(`${pre(lang)}/about`);
    await expect(page.locator('h1')).toHaveText('Jalil Muñoz Robles');
    await expect(page.locator('main p').filter({ hasText: 'UAEMex' }).first()).toContainText(CITY[lang]);
    const web = (await graphOf(page))[2]!;
    expect(web['@type']).toBe('ProfilePage');
    expect(web.mainEntity).toEqual({ '@id': 'https://mrjalil.com/#person' });
  });
}

/** Ancho y alto de la tarjeta JPEG servida (marcador SOFn), y que pese menos de 300 KB (límite práctico de WhatsApp). */
const jpgSize = async (request: import('@playwright/test').APIRequestContext, url: string) => {
  const res = await request.get(new URL(url).pathname);
  expect(res.status(), url).toBe(200);
  expect(res.headers()['content-type']).toContain('image/jpeg');
  const b = await res.body();
  expect(b.length, url).toBeLessThan(300_000);
  for (let i = 2; i < b.length; ) {
    const m = b[i + 1]!;
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
    i += 2 + b.readUInt16BE(i + 2);
  }
  return [0, 0];
};

// Tarjeta OG por página (plan 2026-12-12-mejoras-venta): Sobre mí, Proyectos, Servicios, Contacto e índice de muestras.
for (const lang of LANGS) {
  test(`${lang}: cada página fija lleva su propia tarjeta OG`, async ({ page, request }) => {
    const pages: [string, string][] = [
      ['/about', 'about'],
      ['/quantum-ai', 'quantum-ai'],
      ['/activities', 'activities'],
      ['/projects', 'projects'],
      ['/services', 'services'],
      ['/services/forecasting', 'services'],
      ['/contact', 'contact'],
      [lang === 'es' ? '/muestras' : '/samples', 'samples'],
    ];
    const seen = new Set<string>();
    for (const [path, card] of pages) {
      await page.goto(`${pre(lang)}${path}`);
      const img = await meta(page, 'meta[property="og:image"]');
      expect(img).toBe(`https://mrjalil.com/og/v4/${lang}/${card}.jpg`);
      expect(await meta(page, 'meta[name="twitter:image"]')).toBe(img);
      expect(await meta(page, 'meta[name="twitter:card"]')).toBe('summary_large_image');
      expect((await meta(page, 'meta[property="og:image:alt"]'))?.length).toBeGreaterThan(10);
      if (!seen.has(img!)) expect(await jpgSize(request, img!)).toEqual([1200, 630]);
      seen.add(img!);
    }
    expect(seen.size).toBe(7);
  });
}

test('cada sitio de muestra lleva su tarjeta OG en todas sus páginas', async ({ page, request }) => {
  for (const s of samples) {
    await page.goto(s.url);
    const img = await meta(page, 'meta[property="og:image"]');
    expect(img).toBe(`https://mrjalil.com/og/v4/es/samples/${s.slug}.jpg`);
    expect(await meta(page, 'meta[name="twitter:image"]')).toBe(img);
    expect(await meta(page, 'meta[property="og:image:alt"]')).toContain(s.name);
    expect(await jpgSize(request, img!)).toEqual([1200, 630]);
  }
  // una subpágina usa la misma tarjeta que la portada de su muestra
  await page.goto('/es/muestras/tierra-alta/carrito');
  expect(await meta(page, 'meta[property="og:image"]')).toBe('https://mrjalil.com/og/v4/es/samples/tierra-alta.jpg');
});

test('las demás páginas tienen su WebPage sin apuntar a la persona', async ({ page }) => {
  await page.goto('/es/services');
  const web = (await graphOf(page))[2]!;
  expect(web['@type']).toBe('WebPage');
  expect(web['@id']).toBe('https://mrjalil.com/es/services/#webpage');
  expect(web.about).toBeUndefined();
});

test('robots.txt abre el sitio a buscadores y a rastreadores de IA', async ({ request }) => {
  const txt = await (await request.get('/robots.txt')).text();
  for (const bot of ['*', 'GPTBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended']) expect(txt).toContain(`User-agent: ${bot}\nAllow: /`);
  expect(txt).not.toMatch(/Disallow/);
  expect(txt).toContain('Sitemap: https://mrjalil.com/sitemap-index.xml');
});

test('llms.txt y llms-full.txt en texto plano', async ({ request }) => {
  for (const path of ['/llms.txt', '/llms-full.txt']) {
    const res = await request.get(path);
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toContain('text/plain');
    const txt = await res.text();
    expect(txt.startsWith('# Jalil Muñoz Robles (mrjalil)')).toBe(true);
    for (const u of ['/about', '/es/about', '/es/contact']) expect(txt).toContain(`https://mrjalil.com${u}`);
  }
});

test('el sitemap trae lastmod', async ({ request }) => {
  const xml = await (await request.get('/sitemap-0.xml')).text();
  const urls = xml.match(/<url>/g)!.length;
  expect(xml.match(/<lastmod>\d{4}-\d{2}-\d{2}T/g)?.length).toBe(urls);
  // las páginas noindex no se listan (plan 2026-12-12-mejoras-venta)
  expect(xml).not.toMatch(/\/contact\/(sent|error)\/?</);
  expect(xml).not.toMatch(/\/404\/?</);
  expect(xml).toContain('<loc>https://mrjalil.com/es/contact/</loc>');
});
