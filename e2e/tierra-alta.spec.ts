import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/**
 * Movimiento de Tierra Alta (2026-12-11): jarrón 3D del hero, visor 360° de la ficha, vuelo al
 * carrito y telar que se dibuja. Ficha: docs/features/2026-12-11-tierra-alta-dinamica.md.
 */
const TA = '/es/muestras/tierra-alta';
const JARRON = `${TA}/producto/jarron-ceniza`;
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const CHUNK = /tierra-alta-pot\.[\w-]+\.js/;

const hasWebGL2 = (page: Page) => page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'));

test.describe('Tierra Alta: movimiento permitido', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('hero: el canvas 3D aparece después de load sobre la ilustración y responde al scroll', async ({ page }) => {
    await page.goto(TA);
    const art = page.locator('[data-hero-pot]');
    // Lo primero que se pinta es la ilustración estática del jarrón terminado.
    await expect(art.locator('svg [data-pot]')).toBeAttached();
    test.skip(!(await hasWebGL2(page)), 'Este navegador no tiene WebGL2: queda la ilustración (correcto).');
    await expect(art.locator('canvas.ta-canvas')).toHaveCount(1, { timeout: 15_000 });
    await expect(art).toHaveClass(/is-3d/);
    await expect(art).toHaveAttribute('data-p', '0.000');
    await page.evaluate(() => window.scrollTo(0, 400));
    await expect(art).not.toHaveAttribute('data-p', '0.000');
  });

  test('ficha del jarrón: visor 360° con nombre accesible, flechas y axe', async ({ page }) => {
    await page.goto(JARRON);
    test.skip(!(await hasWebGL2(page)), 'Sin WebGL2 queda la ilustración estática.');
    const slider = page.getByRole('slider', { name: /Vista 360° de Jarrón Ceniza/ });
    await expect(slider).toBeVisible({ timeout: 15_000 });
    await expect(slider).toHaveAttribute('aria-valuenow', '0');
    await slider.focus();
    await page.keyboard.press('ArrowRight');
    await expect(slider).toHaveAttribute('aria-valuenow', '15');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await expect(slider).toHaveAttribute('aria-valuenow', '345');
    await page.keyboard.press('Home');
    await expect(slider).toHaveAttribute('aria-valuenow', '0');
    await expect(page.locator('.spin360__hint')).toContainText('flechas');
    const r = await new AxeBuilder({ page }).withTags(tags).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });

  test('otras fichas no traen visor 360°', async ({ page }) => {
    await page.goto(`${TA}/producto/cuenco-maiz`);
    await expect(page.locator('[data-spin360]')).toHaveCount(0);
    await expect(page.getByRole('slider')).toHaveCount(0);
  });

  test('agregar al carrito: la miniatura vuela al carrito y el contador sube', async ({ page }) => {
    await page.goto(JARRON);
    const count = page.locator('[data-cart-count]');
    await expect(count).toContainText('0');
    await page.getByRole('button', { name: 'Agregar al carrito' }).click();
    await expect(page.locator('.ta-fly')).toHaveCount(1);
    await expect(page.locator('.ta-fly')).toHaveAttribute('aria-hidden', 'true');
    await expect(count).toContainText('1');
    await expect(page.locator('.ta-fly')).toHaveCount(0, { timeout: 3_000 });
    await page.getByRole('button', { name: 'Agregar al carrito' }).click();
    await expect(count).toContainText('2');
  });

  test('textiles: el patrón de telar se dibuja al entrar en pantalla y termina en dashoffset 0', async ({ page }) => {
    await page.goto(TA);
    const weave = page.locator('svg.weave');
    await expect(weave).toHaveAttribute('data-draw', 'ready');
    await weave.scrollIntoViewIfNeeded();
    await expect(weave).toHaveAttribute('data-draw', 'go');
    await expect.poll(
      () => weave.evaluate((svg) => Math.max(...[...svg.querySelectorAll('.draw')].map((e) => Math.abs(parseFloat(getComputedStyle(e).strokeDashoffset) || 0)))),
      { timeout: 6_000 },
    ).toBe(0);
  });

  test('sin kickers sobre los encabezados y «Ejemplo» dentro del h2 de opiniones', async ({ page }) => {
    await page.goto(TA);
    await expect(page.locator('.eyebrow')).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 2, name: /Lo que dirían quienes compran/ }).locator('.ejemplo')).toHaveText('Ejemplo');
  });
});

test.describe('Tierra Alta: reduced-motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('hero e ilustración estática, sin pedir el chunk 3D', async ({ page }) => {
    const asked: string[] = [];
    page.on('request', (r) => { if (CHUNK.test(r.url())) asked.push(r.url()); });
    await page.goto(TA, { waitUntil: 'load' });
    await page.waitForTimeout(2_500); // más que el tiempo ocioso del arranque
    await expect(page.locator('[data-hero-pot] canvas')).toHaveCount(0);
    await expect(page.locator('[data-hero-pot] svg')).toBeVisible();
    await expect(page.locator('[data-hero-pot]')).not.toHaveClass(/is-3d/);
    await page.goto(JARRON, { waitUntil: 'load' });
    await page.waitForTimeout(2_500);
    await expect(page.locator('.spin360')).toHaveCount(0);
    await expect(page.locator('.pdp .art svg')).toBeVisible();
    expect(asked).toEqual([]);
  });

  test('vuelo omitido pero el contador sube; telar completo desde el inicio', async ({ page }) => {
    await page.goto(JARRON);
    await page.getByRole('button', { name: 'Agregar al carrito' }).click();
    await expect(page.locator('[data-cart-count]')).toContainText('1');
    await expect(page.locator('.ta-fly')).toHaveCount(0);
    await page.goto(TA);
    const weave = page.locator('svg.weave');
    await expect(weave).not.toHaveAttribute('data-draw', /.+/);
    const off = await weave.locator('.draw').first().evaluate((e) => parseFloat(getComputedStyle(e).strokeDashoffset) || 0);
    expect(off).toBe(0);
  });
});

test.describe('Tierra Alta: sin JavaScript', () => {
  test('todo el contenido visible en su estado final', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto(TA);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('img', { name: /jarrón de barro terminado sobre el torno/ })).toBeVisible();
    await expect(page.locator('[data-hero-pot] canvas')).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 2, name: 'Textiles de telar, hilo por hilo' })).toBeVisible();
    await expect(page.getByRole('img', { name: /Patrón de telar/ })).toBeVisible();
    await expect(page.locator('svg.weave')).not.toHaveAttribute('data-draw', /.+/);
    await expect(page.locator('[data-product]')).toHaveCount(12);
    await page.goto(JARRON);
    await expect(page.getByRole('img', { name: 'Ilustración de Jarrón Ceniza' })).toBeVisible();
    await expect(page.getByRole('slider')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Agregar al carrito' })).toBeVisible();
    await ctx.close();
  });
});
