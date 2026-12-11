/**
 * Texturas reales de los planetas (public/planets/v1/): llegan después del LCP, solo en la escena
 * animada; 1K en móvil (≤ 2 MB en total); nunca con reduced-motion.
 */
import { expect, test, type Page } from '@playwright/test';

const watch = (page: Page) => {
  const reqs: { path: string; t: number; size: Promise<number> }[] = [];
  page.context().on('response', (r) => {
    const path = new URL(r.url()).pathname;
    if (/^\/planets\/|\/_astro\/planets\./.test(path)) reqs.push({ path, t: Date.now(), size: r.body().then((b) => b.length, () => 0) });
  });
  return reqs;
};

test.describe('planetas con texturas reales', () => {
  test.describe.configure({ timeout: 90_000 });

  test('llegan después del LCP y no hay errores', async ({ page }) => {
    const reqs = watch(page);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');
    await expect(page.locator('[data-hero-canvas][data-planets="ready"]')).toHaveCount(1, { timeout: 60_000 });
    const lcp = await page.evaluate(() => new Promise<number>((done) => {
      new PerformanceObserver((l) => { const e = l.getEntries().at(-1); done(e ? performance.timeOrigin + e.startTime : 0); }).observe({ type: 'largest-contentful-paint', buffered: true });
    }));
    const paths = reqs.map((r) => r.path);
    for (const f of ['earth-day', 'earth-night', 'saturn', 'saturn-ring', 'neptune']) expect(paths.some((p) => p.includes(`/${f}-`) || p.endsWith(`/${f}.ktx2`))).toBe(true);
    for (const r of reqs) expect(r.t, r.path).toBeGreaterThanOrEqual(lcp - 5);
    expect(errors).toEqual([]);
  });

  test('móvil: solo 1K y menos de 2 MB', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    const reqs = watch(page);
    await page.goto('/');
    await expect(page.locator('[data-hero-canvas][data-planets="ready"]')).toHaveCount(1, { timeout: 60_000 });
    const ktx = reqs.filter((r) => r.path.endsWith('.ktx2'));
    expect(ktx.length).toBeGreaterThan(8);
    expect(ktx.filter((r) => r.path.includes('-2k'))).toEqual([]);
    const total = (await Promise.all(ktx.map((r) => r.size))).reduce((a, b) => a + b, 0);
    expect(total).toBeLessThan(2 * 1024 * 1024);
    await ctx.close();
  });

  test('reduced-motion: no baja texturas de planetas', async ({ browser }) => {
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
