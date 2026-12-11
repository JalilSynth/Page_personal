import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const CA = '/es/muestras/clinica-alba';
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

/** Elige especialidad y médico en la agenda para que aparezcan los días con su banda. */
async function abrirDias(page: import('@playwright/test').Page) {
  await page.goto(`${CA}/agenda`);
  await page.getByLabel('Especialidad').selectOption('medicina-general');
  await page.getByLabel('Médico').selectOption('teodoro-albarran');
  await expect(page.locator('[data-days] .band')).toHaveCount(6);
}

test.describe('Clinica Alba dinamica: con movimiento', () => {
  test('agenda: la banda de disponibilidad se llena (scaleX) al entrar en vista, una vez', async ({ page }) => {
    await abrirDias(page);
    const banda = page.locator('[data-days] .band').first();
    await banda.scrollIntoViewIfNeeded();
    await expect(banda).toHaveAttribute('data-llena', '1');
    const m = await banda.locator('i').evaluate((el) => getComputedStyle(el).transform);
    const sx = Number(m.replace(/^matrix\(/, '').split(',')[0]);
    expect(sx).toBeGreaterThan(0);
    expect(sx).toBeLessThanOrEqual(1);
    // Solo transform: la banda no cambia de tamaño en el layout.
    const ancho = await banda.evaluate((el) => el.getBoundingClientRect().width);
    expect(ancho).toBeGreaterThan(20);
    // El dato también está en texto para lectores de pantalla.
    await expect(page.locator('[data-days] label').first()).toContainText(/horarios libres/);
  });

  test('íconos: el trazo se dibuja y termina con dashoffset 0', async ({ page }) => {
    await page.goto(CA);
    const icono = page.locator('.spec__ic svg').nth(1);
    await icono.scrollIntoViewIfNeeded();
    await expect(icono).toHaveAttribute('data-dibujado', '1', { timeout: 8000 });
    const offsets = await icono.locator('[data-draw]').evaluateAll((els) => els.map((el) => getComputedStyle(el).strokeDashoffset));
    expect(offsets.length).toBeGreaterThan(0);
    for (const o of offsets) expect(parseFloat(o)).toBe(0);
  });

  test('recorrido: la imagen se acerca un poco con el scroll (entre 1.00 y 1.06)', async ({ page }) => {
    await page.goto(CA);
    const media = page.locator('#espacios [data-ken]').first();
    await media.scrollIntoViewIfNeeded();
    await page.mouse.wheel(0, 120);
    await expect.poll(async () => media.locator('svg').evaluate((el) => (el as SVGElement).style.transform)).toMatch(/scale\(1\.0\d+\)/);
    const t = await media.locator('svg').evaluate((el) => (el as SVGElement).style.transform);
    const s = Number(/scale\(([\d.]+)\)/.exec(t)![1]);
    expect(s).toBeGreaterThanOrEqual(1);
    expect(s).toBeLessThanOrEqual(1.06);
  });

  test('portada: tres espacios con pie de texto, ilustraciones decorativas y axe', async ({ page }) => {
    await page.goto(CA);
    const figuras = page.locator('#espacios figure');
    await expect(figuras).toHaveCount(3);
    await expect(figuras.nth(0)).toContainText('Recepción');
    await expect(figuras.nth(1)).toContainText('Consultorio');
    await expect(figuras.nth(2)).toContainText('Sala de espera');
    await expect(page.locator('#espacios svg[aria-hidden="true"]')).toHaveCount(3);
    const r = await new AxeBuilder({ page }).withTags(tags).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });

  test('agenda con bandas: axe sin violaciones', async ({ page }) => {
    await abrirDias(page);
    await page.locator('[data-days] label').first().click();
    const r = await new AxeBuilder({ page }).withTags(tags).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });
});

test.describe('Clinica Alba dinamica: movimiento reducido', () => {
  test.use({ reducedMotion: 'reduce' });

  test('todo en su estado final y sin animaciones', async ({ page }) => {
    await page.goto(CA);
    await page.waitForLoadState('load');
    const icono = page.locator('.spec__ic svg').nth(1);
    await icono.scrollIntoViewIfNeeded();
    await page.locator('#espacios').scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    await expect(icono).not.toHaveAttribute('data-dibujado', '1');
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    const trazo = await icono.locator('[data-draw]').first().evaluate((el) => getComputedStyle(el).strokeDashoffset);
    expect(parseFloat(trazo)).toBe(0);
    expect(await page.locator('#espacios svg').first().evaluate((el) => (el as SVGElement).style.transform)).toBe('');
    await expect(page.locator('#espacios figure')).toHaveCount(3);
  });

  test('agenda: las bandas quedan llenas a su razón, sin animar', async ({ page }) => {
    await abrirDias(page);
    await page.waitForTimeout(300);
    await expect(page.locator('[data-days] .band').first()).not.toHaveAttribute('data-llena', '1');
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    const m = await page.locator('[data-days] .band i').first().evaluate((el) => getComputedStyle(el).transform);
    const sx = Number(m.replace(/^matrix\(/, '').split(',')[0]);
    expect(sx).toBeGreaterThan(0);
    expect(sx).toBeLessThanOrEqual(1);
  });
});

test.describe('Clinica Alba dinamica: sin JS', () => {
  test.use({ javaScriptEnabled: false });

  test('portada: especialidades, íconos completos y espacios visibles', async ({ page }) => {
    await page.goto(CA);
    await expect(page.getByRole('heading', { name: 'Así son nuestros espacios' })).toBeVisible();
    await expect(page.locator('#espacios figure')).toHaveCount(3);
    for (const n of [0, 1, 2]) {
      await expect(page.locator('#espacios figure').nth(n).locator('svg')).toBeVisible();
      await expect(page.locator('#espacios figure').nth(n).locator('figcaption')).toBeVisible();
    }
    await expect(page.locator('.spec')).toHaveCount(6);
    await expect(page.locator('.spec__ic svg').first()).toBeVisible();
    await expect(page.locator('.spec__ic svg [data-draw]').first()).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Con quién puedes consultar' })).toBeVisible();
  });

  // Chromium bajo Playwright sigue parseando <noscript> como si hubiera JS (el modo sin JS es por CDP), así
  // que se comprueba que el aviso existe en el HTML, no que se pinte.
  test('agenda: el aviso sin JavaScript viene en el HTML', async ({ page }) => {
    await page.goto(`${CA}/agenda`);
    await expect(page.locator('noscript')).toHaveCount(1);
    await expect(page.getByRole('heading', { name: 'Agenda tu cita' })).toBeVisible();
  });
});
