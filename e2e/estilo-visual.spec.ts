/**
 * Plan docs/plans/2026-12-13-estilo-visual-portafolio.md: evidencia en la primera pantalla (escritorio),
 * botón de pausa (WCAG 2.2.2), «¿Qué es real aquí?», sin «—» en el HTML y la explicación interactiva de Lever.
 */
import { expect, test } from '@playwright/test';
import { LANGS, ui, type Lang } from '../src/i18n/ui';

const pre = (l: Lang) => (l === 'en' ? '' : `/${l}`);
const wake = (page: import('@playwright/test').Page) => page.keyboard.press('Shift');

test.beforeEach(async ({ page }) => {
  await page.route('**/sky/v1/*.ktx2', (r) => r.abort());
  await page.route('**/models/**/*.glb', () => {});
  await page.route('**/planets/v1/*.ktx2', () => {});
});

for (const lang of LANGS) {
  test(`${lang}: las 4 cifras de evidencia van dentro del hero y llevan a su caso`, async ({ page }, info) => {
    await page.goto(`${pre(lang)}/`);
    const items = page.locator('.hero .ev-mini a');
    await expect(items).toHaveCount(4);
    await expect(items.first()).toHaveAttribute('href', new RegExp(`${lang === 'en' ? '' : `/${lang}`}/projects#`));
    if (info.project.name === 'desktop') {
      const vh = page.viewportSize()!.height;
      // la cifra de cada tarjeta (lo que importa) queda sobre el pliegue, también en 1280 × 720
      for (const a of await page.locator('.hero .ev-mini__num').all()) {
        const b = (await a.boundingBox())!;
        expect(b.y + b.height, `${lang}: evidencia bajo el pliegue`).toBeLessThanOrEqual(vh);
      }
    }
  });

  test(`${lang}: «¿Qué es real aquí?» se abre con el teclado`, async ({ page }) => {
    await page.goto(`${pre(lang)}/`);
    const sum = page.locator('.hero details.real summary');
    await expect(sum).toHaveText(new RegExp(ui[lang]['hero.real.title'].replace(/[?]/g, '\\?')));
    await sum.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.hero .real__panel li')).toHaveCount(ui[lang]['hero.real.items'].length);
  });
}

test('sin JS no hay lecturas «—» en el hero', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto('/');
  await expect(page.locator('.hero__hud')).not.toContainText('—');
  await expect(page.locator('[data-hero-pause]')).toBeHidden();
  await ctx.close();
});

test('el botón de pausa detiene la escena y recuerda la elección', async ({ page }) => {
  await page.goto('/?still=1');
  await wake(page);
  const hero = page.locator('[data-hero]');
  await expect(hero).toHaveClass(/is-live/, { timeout: 15_000 });
  const btn = page.locator('[data-hero-pause]');
  await expect(btn).toBeVisible();
  await expect(btn).toHaveText(ui.en['hero.pause']);
  await btn.click();
  await expect(btn).toHaveText(ui.en['hero.play']);
  await expect(hero).toHaveClass(/is-paused/);
  expect(await page.evaluate(() => localStorage.getItem('mrjalil:hero-paused'))).toBe('1');
  await page.reload();
  await wake(page);
  await expect(hero).toHaveClass(/is-live/, { timeout: 15_000 });
  await expect(btn).toHaveText(ui.en['hero.play']);
  await btn.click();
  await expect(btn).toHaveText(ui.en['hero.pause']);
  expect(await page.evaluate(() => localStorage.getItem('mrjalil:hero-paused'))).toBeNull();
});

test.describe('movimiento reducido', () => {
  test.use({ reducedMotion: 'reduce' });
  test('no hay botón de pausa (la escena ya está quieta)', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('[data-hero]')).toHaveClass(/is-live/, { timeout: 15_000 });
    await expect(page.locator('[data-hero-pause]')).toBeHidden();
  });
});

test('Lever: controlar solo por el confusor recupera el efecto', async ({ page }) => {
  await page.goto('/es/projects');
  const lx = page.locator('#lever-explora');
  const est = lx.locator('[data-lx-est]');
  await expect(lx.locator('fieldset')).toBeEnabled();
  const all = Number((await est.textContent())!.replace('−', '-'));
  expect(Math.abs(all - 0.5)).toBeGreaterThan(0.5);
  await lx.locator('input[value=M]').uncheck();
  await lx.locator('input[value=K]').uncheck();
  const only = Number((await est.textContent())!.replace('−', '-'));
  expect(Math.abs(only - 0.5)).toBeLessThan(0.05);
  await expect(lx.locator('[data-lx-verdict]')).toHaveAttribute('data-ok', '1');
});
