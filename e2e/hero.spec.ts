import { expect, test, type Page } from '@playwright/test';

const watchErrors = (page: Page) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  return errors;
};

/** Recorrido del scroll en el que la escena está pegada (p de 0 a 1). */
const run = (page: Page) =>
  page.evaluate(() => {
    const h = document.querySelector<HTMLElement>('[data-hero]')!;
    return h.offsetHeight - h.querySelector<HTMLElement>('.hero__stage')!.offsetHeight;
  });
const progress = (page: Page) =>
  page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('[data-hero]')!).getPropertyValue('--hero-p') || '0'));

test('la escena 3D arranca sobre el póster y no hay errores', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/?still=1');
  await expect(page.locator('[data-hero]')).toHaveClass(/is-live/, { timeout: 15_000 });
  await expect(page.locator('[data-poster]')).toBeVisible();
  await expect(page.locator('[data-r="bodies"]')).not.toHaveText('—');
  expect(errors).toEqual([]);
});

test('el cursor mueve la lectura HUD', async ({ page, isMobile }) => {
  test.skip(isMobile, 'sin cursor en táctil');
  await page.goto('/?still=1');
  await expect(page.locator('[data-hero]')).toHaveClass(/is-live/, { timeout: 15_000 });
  const box = (await page.locator('.hero__stage').boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.8, box.y + box.height * 0.8);
  await expect(page.locator('[data-r="nearest"]')).toHaveText(/u$/, { timeout: 5_000 });
  await page.screenshot({ path: 'test-results/hero-desktop.png' });
});

test('scroll de ida y vuelta: la cámara se aleja hasta los 8 planetas, las rocas se detienen y todo se revierte', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/?still=1');
  const hero = page.locator('[data-hero]');
  await expect(hero).toHaveClass(/is-live/, { timeout: 15_000 });
  await expect(page.locator('[data-r="bodies"]')).not.toHaveText(/^(—|0)$/);
  const stage0 = (await page.locator('.hero__stage').boundingBox())!;
  const r = await run(page);
  expect(r).toBeGreaterThan(400); // la pista existe desde el primer render

  // ida: a la mitad y al final
  await page.evaluate((y) => scrollTo(0, y), Math.round(r / 2));
  await expect.poll(() => progress(page)).toBeGreaterThan(0.45);
  await page.evaluate((y) => scrollTo(0, y), r);
  await expect.poll(() => progress(page)).toBeGreaterThan(0.99);
  // la escena sigue pegada bajo el encabezado, el texto ya se fue
  const stage1 = (await page.locator('.hero__stage').boundingBox())!;
  expect(Math.abs(stage1.y - stage0.y)).toBeLessThan(2);
  await expect(page.locator('.hero__inner')).toBeHidden();
  // etiquetas de los 8 planetas visibles; rocas sin simulación
  const labels = page.locator('.hero__labels');
  await expect(labels).toBeVisible();
  await expect(labels.locator('text')).toHaveCount(8);
  await expect(labels.locator('g:visible text')).toHaveCount(8);
  await expect(page.locator('[data-r="bodies"]')).toHaveText('0', { timeout: 5_000 });

  // vuelta
  await page.evaluate(() => scrollTo(0, 0));
  await expect.poll(() => progress(page)).toBe(0);
  await expect(labels).toBeHidden();
  await expect(page.locator('.hero__inner')).toBeVisible();
  await expect(page.locator('[data-r="bodies"]')).not.toHaveText(/^(—|0)$/, { timeout: 5_000 });
  expect(errors).toEqual([]);
});

test('sin layout shift al cargar con la pista reservada', async ({ page }) => {
  await page.goto('/?still=1');
  await expect(page.locator('[data-hero]')).toHaveClass(/is-live/, { timeout: 15_000 });
  const cls = await page.evaluate(
    () =>
      new Promise<number>((done) => {
        let v = 0;
        new PerformanceObserver((l) => {
          for (const e of l.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) if (!e.hadRecentInput) v += e.value;
        }).observe({ type: 'layout-shift', buffered: true });
        setTimeout(() => done(v), 500);
      }),
  );
  expect(cls).toBeLessThan(0.01);
});

for (const [path, neptune] of [['/', 'NEPTUNE'], ['/es/', 'NEPTUNO'], ['/pt/', 'NETUNO'], ['/fr/', 'NEPTUNE'], ['/de/', 'NEPTUN']] as const) {
  test(`etiquetas de los planetas en ${path}`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(`${path}?still=1`);
    await expect(page.locator('[data-hero]')).toHaveClass(/is-live/, { timeout: 15_000 });
    await page.evaluate((y) => scrollTo(0, y), await run(page));
    await expect(page.locator('.hero__labels text', { hasText: new RegExp(`^${neptune}$`) })).toBeVisible();
    // el póster sin WebGL lleva los mismos nombres
    await expect(page.locator('.poster--all text', { hasText: new RegExp(`^${neptune}$`) }).first()).toHaveCount(1);
    expect(errors).toEqual([]);
  });
}

test.describe('con prefers-reduced-motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('se queda el póster, sin pista de scroll y sin bajar el chunk de three.js', async ({ page }) => {
    const chunks: string[] = [];
    page.on('request', (r) => { if (/\/_astro\/(hero|zoom)\..*\.js$/.test(r.url())) chunks.push(r.url()); });
    await page.goto('/');
    await page.waitForLoadState('load');
    await page.waitForTimeout(2500);
    await expect(page.locator('[data-hero]')).not.toHaveClass(/is-live/);
    await expect(page.locator('[data-poster]')).toBeVisible();
    expect(await run(page)).toBeLessThanOrEqual(400); // solo lo que el texto ya ocupaba en móvil; en escritorio 0
    await page.evaluate(() => scrollTo(0, 300));
    await page.waitForTimeout(300);
    expect(await progress(page)).toBe(0);
    expect(chunks).toEqual([]);
  });
});
