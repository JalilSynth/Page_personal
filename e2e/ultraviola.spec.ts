/**
 * Ultraviola (sitio de muestra, marca ficticia): escena 3D por capítulos con scroll, puntos anclados,
 * respaldo fijo con reduced-motion y sin WebGL, chunk propio (no toca el del inicio), axe y sin desborde.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const URL_UV = '/es/muestras/ultraviola';
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const watch = (page: Page) => {
  const paths: string[] = [];
  page.context().on('request', (r) => paths.push(new URL(r.url()).pathname));
  return paths;
};

test.describe('Ultraviola', () => {
  test.describe.configure({ timeout: 90_000 });

  test('etiqueta de marca ficticia, póster primero y escena 3D con puntos anclados', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const paths = watch(page);
    await page.goto(URL_UV);
    // en móvil la etiqueta de la cabecera se oculta; la nota de la portada siempre se ve
    await expect(page.locator('.uv-hero .note')).toBeVisible();
    await expect(page.locator('.uv-hero .note')).toContainText('Sitio de muestra · marca ficticia');
    await expect(page.locator('.uv-foot')).toContainText('marca ficticia');
    await expect(page.locator('[data-uv-stage].is-3d')).toHaveCount(1, { timeout: 60_000 });
    expect(paths).toContain('/models/ultraviola/v1/headphones.glb');
    // ningún chunk del hero del inicio en esta página
    expect(paths.some((p) => /\/_astro\/hero\./.test(p))).toBe(false);
    await page.locator('#drivers').scrollIntoViewIfNeeded();
    await page.evaluate(() => { const r = document.getElementById('drivers')!.getBoundingClientRect(); scrollTo(0, scrollY + r.top + r.height / 2 - innerHeight / 2); });
    await expect(page.locator('[data-uv-hot] li.is-on').first()).toContainText('Driver', { timeout: 10_000 });
    expect(await noOverflow(page)).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });

  test('reduced-motion: capítulos con imagen fija, sin modelo ni chunk 3D', async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    const paths = watch(page);
    await page.goto(URL_UV);
    await expect(page.locator('body.uv-static')).toHaveCount(1);
    await page.locator('#luces').scrollIntoViewIfNeeded();
    await expect(page.locator('#luces .uv-still img')).toBeVisible();
    await page.waitForTimeout(1500);
    expect(paths.filter((p) => p.endsWith('.glb') || /ultraviola-scene/.test(p))).toEqual([]);
    const r = await new AxeBuilder({ page }).withTags(tags).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
    await ctx.close();
  });

  test('celular de gama media (4 GB, 4 núcleos): sí monta la escena 3D', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 4 });
      Object.defineProperty(navigator, 'deviceMemory', { get: () => 4 });
    });
    await page.goto(URL_UV);
    await expect(page.locator('[data-uv-stage].is-3d')).toHaveCount(1, { timeout: 60_000 });
  });

  test('gama muy baja (2 GB): respaldo fijo', async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(navigator, 'deviceMemory', { get: () => 2 }));
    await page.goto(URL_UV);
    await expect(page.locator('body.uv-static')).toHaveCount(1);
  });

  test('sin WebGL: respaldo fijo', async ({ page }) => {
    await page.addInitScript(() => {
      const orig = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, t: string, ...a: unknown[]) {
        return /webgl/.test(t) ? null : (orig as (...x: unknown[]) => unknown).call(this, t, ...a);
      } as typeof orig;
    });
    await page.goto(URL_UV);
    await expect(page.locator('body.uv-static')).toHaveCount(1);
  });

  test('sin JS: capítulos con su imagen fija y sin los huecos del recorrido', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto(URL_UV);
    await expect(page.locator('[data-uv-stage]')).toBeHidden();
    const ch = page.locator('[data-uv-ch]');
    expect(await ch.count()).toBe(5);
    for (let k = 0; k < 5; k++) await expect(ch.nth(k).locator('.uv-still img')).toBeVisible();
    const box = await ch.nth(1).boundingBox();
    expect(box!.height).toBeLessThan(900); // sin el min-height de 100svh del recorrido
    await ctx.close();
  });

  test('axe con la escena 3D', async ({ page }) => {
    await page.goto(URL_UV);
    await expect(page.locator('[data-uv-stage].is-3d')).toHaveCount(1, { timeout: 60_000 });
    const r = await new AxeBuilder({ page }).withTags(tags).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });
});
