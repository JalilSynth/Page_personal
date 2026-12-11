/**
 * Fondo de las secciones (2026-12-11): llega después de `load` en un chunk aparte, vive en
 * las páginas principales de los 5 idiomas, es decorativo (aria-hidden, sin puntero), el
 * parallax solo usa transform y con reduced-motion queda fijo y sin fugaces.
 */
import { expect, test } from '@playwright/test';

const PAGES = ['/', '/es/', '/de/services/', '/fr/about/', '/pt/projects/', '/en/contact/'];

test.describe('fondo de secciones', () => {
  for (const path of PAGES) {
    test(`se monta en ${path}`, async ({ page }) => {
      await page.goto(path);
      const bd = page.locator('[data-backdrop]');
      await expect(bd).toHaveAttribute('aria-hidden', 'true');
      await expect(bd).toHaveClass(/is-on/, { timeout: 15000 });
      await expect(bd).toHaveAttribute('data-mode', 'live');
      expect(await bd.locator('.backdrop__layer > canvas:not(.backdrop__tw)').count()).toBe(3);
      expect(await bd.evaluate((el) => getComputedStyle(el).pointerEvents)).toBe('none');
      expect(await bd.evaluate((el) => getComputedStyle(el).position)).toBe('fixed');
    });
  }

  test('el chunk llega después de load', async ({ page }) => {
    const seen: number[] = [];
    page.on('request', (r) => { if (/\/_astro\/backdrop\.[\w-]+\.js$/.test(r.url())) seen.push(Date.now()); });
    await page.goto('/services/');
    const loaded = await page.evaluate(() => new Promise<number>((res) => {
      if (document.readyState === 'complete') res(performance.timing.loadEventEnd + 0);
      else addEventListener('load', () => res(Date.now()), { once: true });
    }));
    await expect(page.locator('[data-backdrop]')).toHaveClass(/is-on/, { timeout: 15000 });
    expect(seen.length).toBe(1);
    expect(seen[0]!).toBeGreaterThanOrEqual(loaded - 5);
  });

  test('el cielo del fondo es su propia imagen ligera, no la del hero', async ({ page }) => {
    const got: { path: string; size: number }[] = [];
    page.on('response', async (r) => {
      const path = new URL(r.url()).pathname;
      if (path.startsWith('/backdrop/')) got.push({ path, size: (await r.body().catch(() => Buffer.alloc(0))).length });
    });
    await page.goto('/services/');
    await expect(page.locator('[data-backdrop]')).toHaveClass(/is-on/, { timeout: 15000 });
    await page.waitForLoadState('networkidle');
    expect(got.map((g) => g.path)).toEqual(['/backdrop/v1/sky-1348.webp']);
    expect(got[0]!.size).toBeLessThanOrEqual(40 * 1024);
  });

  test('el parallax mueve las capas con transform y a distinto paso', async ({ page }) => {
    await page.goto('/services/');
    const bd = page.locator('[data-backdrop]');
    await expect(bd).toHaveClass(/is-on/, { timeout: 15000 });
    await page.evaluate(() => scrollTo(0, 600));
    await page.waitForTimeout(300);
    const ys = await bd.locator('.backdrop__layer').evaluateAll((els) => els.map((e) => new DOMMatrix(getComputedStyle(e).transform).m42));
    expect(ys[0]).toBeLessThan(0);
    expect(Math.abs(ys[2]!)).toBeGreaterThan(Math.abs(ys[0]!));
  });

  test('una fugaz aparece y se va', async ({ page }) => {
    await page.goto('/about/');
    const bd = page.locator('[data-backdrop]');
    await expect(bd).toHaveClass(/is-on/, { timeout: 15000 });
    await bd.dispatchEvent('backdrop:meteor');
    await expect(bd).toHaveAttribute('data-meteors', '1');
    await expect(bd.locator('.backdrop__meteor')).toHaveCount(0, { timeout: 3000 });
  });

  test.describe('con reduced-motion', () => {
    test.use({ reducedMotion: 'reduce' });
    test('queda fijo: sin titileo, sin parallax, sin fugaces', async ({ page }) => {
      await page.goto('/services/');
      const bd = page.locator('[data-backdrop]');
      await expect(bd).toHaveClass(/is-on/, { timeout: 15000 });
      await expect(bd).toHaveAttribute('data-mode', 'static');
      expect(await bd.locator('.backdrop__tw').count()).toBe(0);
      await page.evaluate(() => scrollTo(0, 800));
      await page.waitForTimeout(300);
      const ys = await bd.locator('.backdrop__layer').evaluateAll((els) => els.map((e) => new DOMMatrix(getComputedStyle(e).transform).m42));
      expect(ys.every((y) => y === 0)).toBe(true);
      await bd.dispatchEvent('backdrop:meteor');
      expect(await bd.getAttribute('data-meteors')).toBeNull();
    });
  });
});
