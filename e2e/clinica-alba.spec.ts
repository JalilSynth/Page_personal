import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const CA = '/es/muestras/clinica-alba';
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
/** Chunk de la escena 3D de la maqueta (three.js). */
const CHUNK_3D = /\/_astro\/clinica-alba-maqueta\.[^/]*\.js$/;
const watch = (page: import('@playwright/test').Page) => {
  const paths: string[] = [];
  page.on('request', (r) => paths.push(new URL(r.url()).pathname));
  return paths;
};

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

  test('recorrido 3D: el canvas se funde sobre el póster y el scroll mueve el avance', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const paths = watch(page);
    await page.goto(CA);
    const stage = page.locator('#espacios [data-walk]');
    await expect(stage.locator('img')).toHaveAttribute('src', `${CA}/maqueta.svg`);
    await expect(stage).toHaveClass(/is-3d/, { timeout: 30_000 });
    await expect(stage.locator('canvas[aria-hidden="true"]')).toHaveCount(1);
    expect(paths.some((p) => CHUNK_3D.test(p))).toBe(true);
    // el escenario entra por abajo: recepción; centrado y más arriba: avanza hacia el consultorio
    const at = (f: number) => page.evaluate((k) => {
      const el = document.querySelector('[data-walk]')!;
      const r = el.getBoundingClientRect();
      scrollTo(0, scrollY + r.top + r.height / 2 - innerHeight * k);
    }, f);
    await at(0.95);
    await expect.poll(async () => Number(await stage.getAttribute('data-progress'))).toBe(0);
    await at(0.5);
    await expect.poll(async () => Number(await stage.getAttribute('data-progress'))).toBeGreaterThan(0.4);
    await at(0.2);
    await expect.poll(async () => Number(await stage.getAttribute('data-progress'))).toBe(1);
    await expect(stage).toHaveAttribute('data-room', '2', { timeout: 5000 });
    await expect(page.locator('#espacios .walk__stops li')).toHaveText(['Recepción', 'Sala de espera', 'Consultorio']);
    expect(errors).toEqual([]);
  });

  test('recorrido 3D: celular de gama media (4 GB, 4 núcleos) también lo monta', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 4 });
      Object.defineProperty(navigator, 'deviceMemory', { get: () => 4 });
    });
    await page.goto(CA);
    await expect(page.locator('#espacios [data-walk]')).toHaveClass(/is-3d/, { timeout: 30_000 });
  });

  test('recorrido 3D: gama muy baja (2 GB) se queda en el póster sin pedir el chunk 3D', async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(navigator, 'deviceMemory', { get: () => 2 }));
    const paths = watch(page);
    await page.goto(CA);
    await page.waitForLoadState('load');
    const stage = page.locator('#espacios [data-walk]');
    await expect(stage).toHaveAttribute('data-modo', 'fijo');
    await page.waitForTimeout(2500);
    await expect(stage.locator('canvas')).toHaveCount(0);
    await expect(stage).not.toHaveClass(/is-3d/);
    await expect(stage.locator('img')).toBeVisible();
    expect(paths.filter((p) => CHUNK_3D.test(p))).toEqual([]);
  });

  test('recorrido 3D: axe sin violaciones con el canvas montado', async ({ page }) => {
    await page.goto(CA);
    await expect(page.locator('#espacios [data-walk]')).toHaveClass(/is-3d/, { timeout: 30_000 });
    const r = await new AxeBuilder({ page }).withTags(tags).include('#espacios').analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });

  test('portada: tres espacios con pie de texto, ilustraciones decorativas y axe', async ({ page }) => {
    await page.goto(CA);
    const figuras = page.locator('#espacios .space');
    await expect(figuras).toHaveCount(3);
    await expect(figuras.nth(0)).toContainText('Recepción');
    await expect(figuras.nth(1)).toContainText('Consultorio');
    await expect(figuras.nth(2)).toContainText('Sala de espera');
    await expect(page.locator('#espacios .spaces img[alt*="maqueta 3D"]')).toHaveCount(3); // capturas del modelo 3D
    await expect(page.locator('#espacios .walk figcaption')).toContainText('Maqueta de ejemplo');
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

  test('todo en su estado final y sin animaciones; el recorrido se queda en el póster sin pedir el chunk 3D', async ({ page }) => {
    const paths = watch(page);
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
    const stage = page.locator('#espacios [data-walk]');
    await expect(stage).toHaveAttribute('data-modo', 'fijo');
    await page.waitForTimeout(2000);
    await expect(stage.locator('canvas')).toHaveCount(0);
    await expect(stage).not.toHaveClass(/is-3d/);
    await expect(stage.locator('img')).toBeVisible();
    expect(paths.filter((p) => CHUNK_3D.test(p))).toEqual([]);
    await expect(page.locator('#espacios .space')).toHaveCount(3);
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
    await expect(page.locator('#espacios .space')).toHaveCount(3);
    for (const n of [0, 1, 2]) {
      await expect(page.locator('#espacios .space').nth(n).locator('img')).toBeVisible();
      await expect(page.locator('#espacios .space').nth(n).locator('figcaption')).toBeVisible();
    }
    // recorrido: el póster (estado final) se ve, sin canvas ni clase de 3D
    const stage = page.locator('#espacios [data-walk]');
    await stage.scrollIntoViewIfNeeded();
    await expect(stage.locator('img')).toBeVisible();
    await expect(stage.locator('canvas')).toHaveCount(0);
    await expect(stage).not.toHaveClass(/is-3d/);
    await expect(stage).toHaveAttribute('data-room', '2');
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
