/**
 * Lo que un reclutador ve sin hacer scroll (plan docs/plans/2026-12-12-mejoras-venta.md):
 * los dos botones (Quantum + AI y contacto) caben en la primera pantalla en móvil y escritorio,
 * la disponibilidad y los perfiles viven dentro de la placa del hero, y cada página fija
 * tiene su propia meta description.
 */
import { expect, test } from '@playwright/test';
import { LANGS, ui, type Lang } from '../src/i18n/ui';
import { pageDescription, type FixedPage } from '../src/lib/meta';

const pre = (l: Lang) => (l === 'en' ? '' : `/${l}`);

for (const lang of LANGS) {
  test(`${lang}: los botones de Quantum + AI y contacto quedan en la primera pantalla`, async ({ page }) => {
    await page.goto(`${pre(lang)}/`);
    const vh = page.viewportSize()!.height;
    const ctas = page.locator('.hero__plate .ctas a');
    await expect(ctas).toHaveCount(2);
    await expect(ctas.nth(0)).toHaveAttribute('href', lang === 'en' ? '/quantum-ai' : `/${lang}/quantum-ai`);
    await expect(ctas.nth(1)).toHaveAttribute('href', lang === 'en' ? '/contact' : `/${lang}/contact`);
    for (const a of await ctas.all()) {
      const b = (await a.boundingBox())!;
      expect(b.y + b.height, `${lang}: botón bajo el pliegue`).toBeLessThanOrEqual(vh);
    }
  });

  test(`${lang}: disponibilidad y perfiles dentro de la placa del hero`, async ({ page }) => {
    await page.goto(`${pre(lang)}/`);
    const status = page.locator('.hero__plate [data-open]');
    await expect(status).toBeVisible();
    await expect(status).toContainText(ui[lang]['home.open']);
    await expect(status.locator(`a[href^="https://github.com/"][rel~="me"]`)).toBeVisible();
    await expect(status.locator('a[href*="linkedin.com/in/"][rel~="me"]')).toBeVisible(); // site.ts usa import.meta.env: no se importa en e2e
    // ya no hay una franja aparte con el mismo texto debajo del hero
    await expect(page.getByText(ui[lang]['home.open'], { exact: false })).toHaveCount(1);
  });

  test(`${lang}: cada página fija tiene su propia meta description`, async ({ page }) => {
    const seen = new Set<string>();
    await page.goto(`${pre(lang)}/`);
    seen.add((await page.locator('meta[name="description"]').getAttribute('content'))!);
    for (const p of ['about', 'projects', 'now', 'contact'] as FixedPage[]) {
      await page.goto(`${pre(lang)}/${p}`);
      const d = await page.locator('meta[name="description"]').getAttribute('content');
      expect(d).toBe(pageDescription(lang, p));
      expect(await page.locator('meta[property="og:description"]').getAttribute('content')).toBe(d);
      seen.add(d!);
    }
    expect(seen.size).toBe(5);
  });
}

test('nombre completo: en el encabezado y en una sola línea en la placa, de 320 px a escritorio', async ({ page, isMobile }) => {
  test.setTimeout(120_000); // 4 anchos × 5 idiomas
  for (const width of isMobile ? [320, 360, 390, 412] : [768, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    for (const lang of LANGS) {
      await page.goto(`${pre(lang)}/`);
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator('header .brand')).toHaveText('Jalil Muñoz Robles');
      const h1 = page.locator('.hero__plate h1');
      await expect(h1).toHaveText('Jalil Muñoz Robles');
      const lines = await h1.evaluate((el) => {
        const r = document.createRange();
        r.selectNodeContents(el);
        return new Set([...r.getClientRects()].map((b) => Math.round(b.top))).size;
      });
      expect(lines, `${lang} a ${width} px`).toBe(1);
      const brand = await page.locator('header .brand span').last().evaluate((el) => el.getClientRects().length);
      expect(brand, `encabezado, ${lang} a ${width} px`).toBe(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    }
  }
});

test('escritorio: la disponibilidad también se ve sin scroll (inglés)', async ({ page, isMobile }) => {
  test.skip(isMobile, 'en móvil van primero los botones');
  await page.goto('/');
  const b = (await page.locator('.hero__plate [data-open]').boundingBox())!;
  expect(b.y + b.height).toBeLessThanOrEqual(page.viewportSize()!.height);
});

test.describe('línea hacia Servicios en el inicio', () => {
  for (const lang of ['en', 'es', 'pt', 'fr', 'de'] as const) {
    test(`${lang}: texto traducido y enlace a /services`, async ({ page }) => {
      await page.goto(lang === 'en' ? '/' : `/${lang}/`);
      const line = page.locator('[data-services-line]');
      await expect(line).toContainText(ui[lang]['home.servicesLine']);
      const a = line.getByRole('link', { name: new RegExp(ui[lang]['home.servicesLink']) });
      await expect(a).toHaveAttribute('href', lang === 'en' ? '/services' : `/${lang}/services`);
    });
  }
});
