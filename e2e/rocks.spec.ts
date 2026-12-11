/**
 * Asteroides de Blender (public/models/v1/asteroids.glb): llegan después del primer cuadro y del
 * LCP, solo en la escena animada; nunca con reduced-motion ni sin WebGL.
 */
import { expect, test, type Page } from '@playwright/test';

const watch = (page: Page) => {
  const reqs: { path: string; t: number }[] = [];
  page.context().on('request', (r) => {
    const path = new URL(r.url()).pathname;
    if (/^\/models\/|\/_astro\/rocks\./.test(path)) reqs.push({ path, t: Date.now() });
  });
  return reqs;
};

test.describe('asteroides de Blender', () => {
  test.describe.configure({ timeout: 90_000 });

  test('escena animada: el GLB llega después del primer cuadro y del LCP, y cambia las rocas', async ({ page }) => {
    const reqs = watch(page);
    await page.addInitScript(() => {
      new MutationObserver((_, mo) => {
        if (document.querySelector('[data-hero]')?.classList.contains('is-live')) {
          (window as unknown as { __live: number }).__live = performance.timeOrigin + performance.now();
          mo.disconnect();
        }
      }).observe(document, { subtree: true, attributes: true, attributeFilter: ['class'] });
    });
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');
    await expect(page.locator('[data-hero-canvas][data-rocks="ready"]')).toHaveCount(1, { timeout: 60_000 });
    const live = await page.evaluate(() => (window as unknown as { __live: number }).__live);
    const lcp = await page.evaluate(() => new Promise<number>((done) => {
      new PerformanceObserver((l) => { const e = l.getEntries().at(-1); done(e ? performance.timeOrigin + e.startTime : 0); }).observe({ type: 'largest-contentful-paint', buffered: true });
    }));
    expect(reqs.map((r) => r.path)).toContain('/models/v1/asteroids.glb');
    for (const r of reqs) {
      expect(r.t, r.path).toBeGreaterThanOrEqual(live - 5);
      expect(r.t, r.path).toBeGreaterThanOrEqual(lcp - 5);
    }
    expect(errors).toEqual([]);
  });

  test('reduced-motion: no baja el GLB ni el chunk de las rocas', async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    const reqs = watch(page);
    await page.goto('/');
    await expect(page.locator('[data-hero-canvas][data-sky="ready"]')).toHaveCount(1, { timeout: 60_000 });
    await page.waitForTimeout(1500);
    expect(reqs).toEqual([]);
    await ctx.close();
  });
});
