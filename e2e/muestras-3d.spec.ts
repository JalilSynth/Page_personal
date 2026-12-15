import { expect, test, type Page } from '@playwright/test';

/**
 * Capturas 3D de las muestras (2026-12-13): la imagen de cada producto u obra es la captura de su modelo de Blender
 * y cada uno abre su visor 3D. Ficha: docs/features/2026-12-13-muestras-capturas-3d.md.
 */
const GB = '/es/muestras/grupo-basalto';
const CR = '/es/muestras/cafecito-riquito';
const CA = '/es/muestras/clinica-alba';
const hasWebGL2 = (page: Page) => page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'));
/** Todas las <img> del selector cargaron (naturalWidth > 0) y salen de /samples/. */
async function allLoaded(page: Page, sel: string, n: number) {
  const imgs = page.locator(sel);
  await expect(imgs).toHaveCount(n);
  for (let k = 0; k < n; k++) {
    const img = imgs.nth(k);
    await img.scrollIntoViewIfNeeded();
    await expect(img).toHaveAttribute('src', /^\/samples\//);
    // loading="lazy": con el CI cargado (escenas 3D en paralelo) la descarga puede pasar de 5 s; se espera al load real.
    await expect
      .poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0), { timeout: 20_000 })
      .toBe(true);
  }
}

test.describe('Capturas 3D en las muestras', () => {
  test('Grupo Basalto: las 10 tarjetas son capturas del modelo, sin dibujos SVG', async ({ page }) => {
    await page.goto(`${GB}/proyectos`);
    await allLoaded(page, '.pcard__art img', 10);
    await expect(page.locator('.pcard__art svg')).toHaveCount(0);
    await page.goto(GB);
    await allLoaded(page, '.hero__art img', 1);
    await expect(page.locator('.hero__art svg')).toHaveCount(0);
  });

  test('Grupo Basalto: la ficha monta el visor sobre la captura y se gira con el mouse y el teclado', async ({ page }, info) => {
    const bad: string[] = [];
    page.on('response', (r) => { if (r.url().includes('/models/grupo-basalto/') && !r.ok()) bad.push(`${r.status()} ${r.url()}`); });
    await page.goto(`${GB}/proyectos/torre-sauce`);
    const art = page.locator('.fx__art');
    await allLoaded(page, '.fx__art > img', 1);
    test.skip(!(await hasWebGL2(page)), 'Sin WebGL2 se queda la captura (correcto).');
    await expect(art).toHaveClass(/is-3d/, { timeout: 30_000 });
    await expect(art.locator('[role="application"]')).toHaveAttribute('aria-label', 'Modelo 3D de Torre Sauce');
    const before = await art.getAttribute('data-orbit');
    if (info.project.name === 'desktop') {
      const box = (await art.boundingBox())!;
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width / 2 + 120, box.y + box.height / 2, { steps: 6 });
      await page.mouse.up();
      await expect.poll(() => art.getAttribute('data-orbit')).not.toBe(before);
    }
    await art.locator('[role="application"]').focus();
    await page.keyboard.press('Home');
    await expect(art).toHaveAttribute('data-orbit', '-0.560,1.100,0.720');
    await art.getByRole('button', { name: 'Acercar' }).click();
    await expect(art).toHaveAttribute('data-orbit', /,0\.600$/);
    expect(bad).toEqual([]);
  });

  test('Cafecito: los 23 productos tienen captura y «Ver en 3D» abre y cierra el visor', async ({ page }) => {
    await page.goto(`${CR}/menu`);
    await allLoaded(page, '.item__shot > img', 23);
    const btn = page.getByRole('button', { name: /Ver en 3D: Moka de la casa/ });
    await btn.scrollIntoViewIfNeeded();
    await btn.click();
    const dlg = page.locator('dialog[data-visor-dialog]');
    await expect(dlg).toBeVisible();
    await expect(dlg.getByRole('heading', { name: 'Moka de la casa en 3D' })).toBeVisible();
    await expect.poll(() => dlg.locator('[data-visor-img]').evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
    if (await hasWebGL2(page)) await expect(dlg.locator('[data-visor-art]')).toHaveClass(/is-3d/, { timeout: 30_000 });
    await page.keyboard.press('Escape');
    await expect(dlg).toBeHidden();
    await expect(btn).toBeFocused();
    await expect(dlg.locator('canvas')).toHaveCount(0); // se liberó el visor
  });

  test('Clínica Alba: la portada y los tres espacios son capturas 3D', async ({ page }) => {
    await page.goto(CA);
    await allLoaded(page, '.hero__art img', 1);
    await allLoaded(page, '#espacios .space__media img', 3);
  });
});
