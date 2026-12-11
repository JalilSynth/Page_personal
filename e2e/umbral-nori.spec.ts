/**
 * Umbral Nori (sitio de muestra, marca ficticia): carta con pestañas y filtro, carrusel con teclado, vista
 * explosionada con etiquetas, alérgenos y leyenda de crudo, pedido simulado; reduced-motion sin giro ni
 * explosión; axe y sin desborde.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const URL_UN = '/es/muestras/umbral-nori';
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const visibleDish = (page: Page) => page.locator('[data-un-dish]:not([hidden])');

test.describe('Umbral Nori', () => {
  test('carta completa: 6 rollos (3 tempura, 3 crudos), 3 entradas y 4 mochis, con precio y alérgenos', async ({ page }) => {
    await page.goto(URL_UN);
    await expect(page.locator('.un-hero .note')).toContainText('Sitio de muestra · marca ficticia');
    await expect(page.locator('[data-un-panel="rollos"] [data-un-item]')).toHaveCount(6);
    await expect(page.locator('[data-un-panel="rollos"] [data-un-item][data-style="tempura"]')).toHaveCount(3);
    await expect(page.locator('[data-un-panel="rollos"] [data-un-item][data-style="crudo"]')).toHaveCount(3);
    await expect(page.locator('[data-un-panel="entradas"] [data-un-item]')).toHaveCount(3);
    await expect(page.locator('[data-un-panel="postres"] [data-un-item]')).toHaveCount(4);
    const all = page.locator('[data-un-dish]');
    await expect(all).toHaveCount(13);
    for (const d of await all.all()) {
      await expect(d.locator('.un-dish__price')).toContainText('MXN');
      expect(await d.locator('.un-allergens .chip').count()).toBeGreaterThan(0);
    }
    // los crudos llevan la leyenda; los de tempura, gluten
    await expect(page.locator('#dish-marea-alta .un-raw')).toContainText('crudos');
    await expect(page.locator('#dish-brasa-lenta .un-raw')).toHaveCount(0);
    await expect(page.locator('#dish-brasa-lenta .un-allergens')).toContainText('Gluten');
    await expect(page.locator('#dish-kushiage-de-queso .un-allergens')).toContainText('Lácteos');
  });

  test('teclado: pestañas con flechas, filtro de crudos, carrusel con flechas, explosión y pedido', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(URL_UN);
    await page.getByRole('tab', { name: 'Rollos' }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('tab', { name: 'Entradas' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tab', { name: 'Entradas' })).toBeFocused();
    await expect(visibleDish(page)).toHaveAttribute('data-un-dish', 'camarones-roca');
    await page.keyboard.press('ArrowLeft');
    await page.getByLabel('Crudos').check();
    await expect(page.locator('[data-un-panel="rollos"] [data-un-item]:not([hidden])')).toHaveCount(3);
    await expect(visibleDish(page)).toHaveAttribute('data-un-dish', 'marea-alta');
    await page.locator('[data-un-pick="marea-alta"]').focus();
    await page.keyboard.press('ArrowRight');
    await expect(visibleDish(page)).toHaveAttribute('data-un-dish', 'umbral');
    await expect(page.locator('[data-un-pick="umbral"]')).toBeFocused();
    await expect(page.locator('[data-un-pick="umbral"]')).toHaveAttribute('aria-pressed', 'true');
    // explosión: capas separadas y etiquetas visibles
    await expect(visibleDish(page).locator('[data-un-explode].is-open')).toHaveCount(1);
    await expect(visibleDish(page).locator('.un-layers li').first()).toBeVisible();
    await visibleDish(page).getByRole('button', { name: 'Pedir' }).click();
    await expect(page.locator('[data-un-live]')).toContainText('Umbral');
    expect(await noOverflow(page)).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
    await page.waitForTimeout(900); // axe sobre el estado quieto, no a media transición del carrusel
    const r = await new AxeBuilder({ page }).withTags(tags).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });

  test('reduced-motion: sin giro ni explosión, lista de ingredientes visible', async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto(URL_UN);
    const li = page.locator('[data-un-panel="rollos"] [data-un-item]').nth(2);
    expect(await li.evaluate((e) => getComputedStyle(e).transform)).toBe('none');
    await expect(visibleDish(page).locator('[data-un-explode].is-open')).toHaveCount(0);
    await expect(visibleDish(page).locator('.un-layers li').nth(4)).toBeVisible();
    const r = await new AxeBuilder({ page }).withTags(tags).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
    await ctx.close();
  });
  test('sin JS (o si el script falla): la carta completa como lista, sin carrusel ni botones muertos', async ({ browser }) => {
    // Los scripts del sitio no llegan (como sin JS o si fallan); axe sí puede correr.
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.route(/\/_astro\/.*\.js$/, (r) => r.abort());
    await page.route((u) => u.pathname.startsWith('/es/muestras/umbral-nori'), async (r) => {
      const res = await r.fetch();
      const html = (await res.text()).replace(/<script type="module"[^>]*>[\s\S]*?<\/script>/g, '');
      await r.fulfill({ response: res, body: html });
    });
    await page.goto(URL_UN);
    await expect(page.locator('.un-tabs')).toBeHidden();
    await expect(page.locator('.un-panel').first()).toBeHidden();
    const all = page.locator('.un-dish');
    const n = await all.count();
    expect(n).toBeGreaterThan(10);
    for (let k = 0; k < n; k++) await expect(all.nth(k).locator('h3')).toBeVisible();
    expect(await page.getByRole('button', { name: 'Pedir' }).count()).toBe(0);
    await expect(all.nth(3).locator('.un-layers li').first()).toBeVisible();
    expect(await noOverflow(page)).toBeLessThanOrEqual(0);
    const r = await new AxeBuilder({ page }).withTags(tags).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
    await ctx.close();
  });
});
