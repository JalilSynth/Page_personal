/**
 * Sitio en 11 idiomas (plan docs/plans/2026-12-04-i18n-pt-fr-de.md): en cada idioma, inicio, contacto,
 * services y una ficha tienen <html lang>, hreflang completo, canonical propio, axe AA sin violaciones y
 * nada desbordado. El selector de idioma funciona con teclado y lleva a la misma página.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { dir, htmlLang } from '../src/i18n/bundle';
import { LANGS, languages, type Lang } from '../src/i18n/ui';

const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const pre = (l: Lang) => (l === 'en' ? '' : `/${l}`);
const pages = ['/', '/contact', '/services', '/services/forecasting'];

for (const lang of LANGS) {
  for (const p of pages) {
    const path = `${pre(lang)}${p === '/' ? '/' : p}`;
    test(`${path}: idioma, hreflang, canonical, axe y sin desborde`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator('html')).toHaveAttribute('lang', htmlLang[lang]);
      await expect(page.locator('html')).toHaveAttribute('dir', dir(lang));
      await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(LANGS.length + 1);
      await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveAttribute('href', new RegExp(`mrjalil\\.com${p === '/' ? '/' : `${p.replace(/\/$/, '')}/`}$`));
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', new RegExp(`mrjalil\\.com${path.replace(/\/$/, '') || '/'}/?$`));
      const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').first().textContent()) ?? '{}');
      expect(ld['@graph'].find((n: { '@id': string }) => n['@id'].endsWith('#webpage')).inLanguage).toBe(htmlLang[lang]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
      const r = await new AxeBuilder({ page }).withTags(tags).analyze();
      expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
    });
  }
}

test('selector de idioma: teclado, aria y misma página en el otro idioma', async ({ page }) => {
  await page.goto('/de/services/forecasting');
  const sel = page.locator('header details[data-langsel]');
  const summary = sel.locator('summary');
  await expect(summary).toHaveAccessibleName(/DE · Sprache: Deutsch/);
  await summary.focus();
  await page.keyboard.press('Enter');
  await expect(sel).toHaveAttribute('open', '');
  const links = sel.getByRole('link');
  await expect(links).toHaveText(LANGS.map((l) => languages[l]));
  await expect(sel.getByRole('link', { name: 'Deutsch' })).toHaveAttribute('aria-current', 'true');
  await page.keyboard.press('Escape');
  await expect(sel).not.toHaveAttribute('open', '');
  await expect(summary).toBeFocused();
  await page.keyboard.press('Enter');
  await sel.getByRole('link', { name: 'Français' }).click();
  await expect(page).toHaveURL(/\/fr\/services\/forecasting\/?$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr-FR');
});

test('pt/fr/de: precios en USD por defecto con la nota de IVA traducida', async ({ page }) => {
  await page.goto('/pt/services/websites');
  await expect(page.locator('html')).toHaveAttribute('data-currency', 'usd');
  await page.getByRole('button', { name: 'MXN' }).click();
  await expect(page.locator('.vat').first()).toHaveText('IVA do México, se aplicável');
});

test('Turnstile y formulario en el idioma de la página', async ({ page }) => {
  await page.goto('/fr/contact');
  await expect(page.locator('.cf-turnstile')).toHaveAttribute('data-language', 'fr');
  await expect(page.locator('input[name="lang"]')).toHaveValue('fr');
  await page.goto('/pt/contact');
  await expect(page.locator('.cf-turnstile')).toHaveAttribute('data-language', 'pt-br');
});

test('404 en cada idioma existe y no se indexa', async ({ page }) => {
  for (const l of LANGS.filter((x) => x !== 'en')) {
    await page.goto(`/${l}/404/`);
    await expect(page.locator('html')).toHaveAttribute('lang', htmlLang[l]);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  }
});

test('árabe: se lee de derecha a izquierda, con su fuente, sin espaciado entre letras y con la cifra en orden', async ({ page }) => {
  await page.goto('/ar/services/forecasting');
  const h1 = page.locator('h1');
  await expect(h1).toHaveCSS('direction', 'rtl');
  await expect(h1).toHaveCSS('letter-spacing', /^(0px|normal)$/);
  expect(await page.evaluate(() => document.fonts.ready.then(() => document.fonts.check("700 24px 'IBM Plex Sans Arabic'", 'مرحبا')))).toBe(true);
  // El menú empieza a la derecha.
  const box = await page.locator('header .brand').boundingBox();
  expect(box!.x + box!.width).toBeGreaterThan(page.viewportSize()!.width * 0.6);
  // «USD 500» se lee de izquierda a derecha dentro del texto en árabe.
  await expect(page.locator('.amt:visible').first()).toHaveText(/\u2066USD [\d,]+\u2069/);
});

test('hindi y japonés: «desde» va después del precio', async ({ page }) => {
  for (const [l, after] of [['hi', 'से शुरू'], ['ja', 'から']] as const) {
    await page.goto(`/${l}/services/forecasting`);
    await expect(page.locator('.price--lg .cur:visible').first()).toHaveText(new RegExp(`USD [\\d,]+\\s*${after}`));
  }
});

test('cada idioma enlaza a su propio CV, y el PDF existe', async ({ page, request }) => {
  for (const [l, hreflang] of Object.entries({ zh: 'zh', ja: 'ja', ar: 'ar', hi: 'hi', id: 'id', ru: 'ru', es: 'es' })) {
    await page.goto(`/${l}/about`);
    const link = page.locator(`a[href="/cv/Jalil_Munoz_Robles_CV_${l.toUpperCase()}.pdf"]`);
    await expect(link).toHaveAttribute('hreflang', new RegExp(`^${hreflang}`));
    const pdf = await request.get((await link.getAttribute('href'))!);
    expect(pdf.status()).toBe(200);
    expect((await pdf.body()).subarray(0, 5).toString()).toBe('%PDF-');
  }
});
