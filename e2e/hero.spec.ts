import { expect, test } from '@playwright/test';

test('la escena 3D arranca sobre el póster y no hay errores', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('/?still=1');
  await expect(page.locator('[data-hero]')).toHaveClass(/is-live/, { timeout: 15_000 });
  await expect(page.locator('.poster')).toBeVisible();
  await expect(page.locator('[data-r="bodies"]')).not.toHaveText('—');
  expect(errors).toEqual([]);
});

test('el cursor mueve la lectura HUD', async ({ page, isMobile }) => {
  test.skip(isMobile, 'sin cursor en táctil');
  await page.goto('/?still=1');
  await expect(page.locator('[data-hero]')).toHaveClass(/is-live/, { timeout: 15_000 });
  const box = (await page.locator('[data-hero]').boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.8, box.y + box.height * 0.8);
  await expect(page.locator('[data-r="nearest"]')).toHaveText(/u$/, { timeout: 5_000 });
  await page.screenshot({ path: 'test-results/hero-desktop.png' });
});

test.describe('con prefers-reduced-motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('se queda el póster y no baja el chunk de three.js', async ({ page }) => {
    const chunks: string[] = [];
    page.on('request', (r) => { if (/\/_astro\/hero\..*\.js$/.test(r.url())) chunks.push(r.url()); });
    await page.goto('/');
    await page.waitForLoadState('load');
    await page.waitForTimeout(2500);
    await expect(page.locator('[data-hero]')).not.toHaveClass(/is-live/);
    await expect(page.locator('.poster')).toBeVisible();
    expect(chunks).toEqual([]);
  });
});
