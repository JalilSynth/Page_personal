import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/**
 * Movimiento de «Un cafecito riquito riquito». Portada 3D (2026-12-12): taza y cuernito sobre un platón ovalado; la
 * leche se vierte con el scroll hasta el corazón y al final cae canela. Fichas: docs/features/2026-12-11-cafecito-riquito-dinamica.md y
 * docs/features/2026-12-12-cafecito-riquito-3d.md.
 */
const CR = '/es/muestras/cafecito-riquito';
const CHUNK = /cafecito-(scene|worker)[.\w-]*\.js/; // escena en worker (OffscreenCanvas) o, de respaldo, en la página
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const hasWebGL2 = (page: Page) => page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'));
/** Pide el chunk 3D en algún momento? (se registra antes de navegar) */
const watchChunk = (page: Page) => {
  const asked: string[] = [];
  page.on('request', (r) => { if (CHUNK.test(r.url()) || r.url().includes('/models/cafecito/')) asked.push(r.url()); });
  return asked;
};

test.describe('Un cafecito riquito riquito: movimiento permitido', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('portada 3D: el canvas se funde sobre el póster y el scroll vierte la leche hasta el corazón', async ({ page }) => {
    const bad: string[] = [];
    page.on('response', (r) => { if (r.url().includes('/models/cafecito/') && !r.ok()) bad.push(`${r.status()} ${r.url()}`); });
    // shaders: un programa que no compila deja la taza vacía; la escena lo reporta con «Shader Error» (y three también)
    const shaderErrors: string[] = [];
    page.on('console', (m) => { if (m.type() === 'error' && /Shader Error/i.test(m.text())) shaderErrors.push(m.text()); });
    await page.goto(CR);
    const stage = page.locator('[data-pour-scene]');
    // Lo primero que se pinta es el póster con el corazón terminado.
    await expect(stage.locator('svg [data-cup]')).toBeAttached();
    test.skip(!(await hasWebGL2(page)), 'Este navegador no tiene WebGL2: queda el póster (correcto).');
    await expect(stage.locator('canvas.cr-canvas')).toHaveCount(1, { timeout: 20_000 });
    // o monta (is-3d) o dice por qué no (data-fail="shader"): así un shader roto falla aquí con su registro
    await expect
      .poll(() => stage.evaluate((el) => (el.classList.contains('is-3d') ? 'is-3d' : (el.dataset.fail ?? 'esperando'))), { timeout: 20_000 })
      .toBe('is-3d');
    expect(shaderErrors, shaderErrors.join('\n')).toEqual([]);
    await expect(stage.locator('canvas')).toHaveAttribute('aria-hidden', 'true');
    await expect(stage).toHaveAttribute('data-pour', '0.00');
    await expect(stage.locator('svg')).toHaveCSS('opacity', '0'); // el póster entero se desvanece
    await expect(stage.locator('svg')).toBeHidden();
    // en celular el arte está debajo del texto: el avance empieza cuando llega a su lugar fijo
    await expect
      .poll(async () => {
        const v = Number(await stage.getAttribute('data-pour'));
        if (v === 0) await page.mouse.wheel(0, 150);
        return v;
      }, { timeout: 10_000 })
      .toBeGreaterThan(0);
    const mid = Number(await stage.getAttribute('data-pour'));
    await page.mouse.wheel(0, 300);
    await expect.poll(async () => Number(await stage.getAttribute('data-pour'))).toBeGreaterThan(mid);
    // la portada se queda fija mientras se vierte: a medio vertido y al terminar, la taza se ve completa
    const inView = async () => {
      const box = (await stage.boundingBox())!;
      const vh = page.viewportSize()!.height;
      return box.y >= 0 && box.y + box.height <= vh + 1;
    };
    await expect
      .poll(async () => {
        const v = Number(await stage.getAttribute('data-pour'));
        if (v < 0.45) await page.mouse.wheel(0, 120);
        return v;
      }, { timeout: 10_000 })
      .toBeGreaterThanOrEqual(0.45);
    expect(await inView()).toBe(true);
    await expect
      .poll(async () => {
        const v = Number(await stage.getAttribute('data-pour'));
        if (v < 1) await page.mouse.wheel(0, 120);
        return v;
      }, { timeout: 10_000 })
      .toBe(1);
    // en un runner lento la rueda puede pasarse del final del vertido (la portada ya se soltó):
    // se regresa poco a poco sin salir del 1 hasta que la taza vuelve a verse completa
    await expect
      .poll(async () => {
        if (await inView()) return true;
        await page.mouse.wheel(0, -40);
        return false;
      }, { timeout: 10_000 })
      .toBe(true);
    await page.mouse.wheel(0, -3000);
    await expect(stage).toHaveAttribute('data-pour', '0.00');
    expect(bad).toEqual([]);
    expect(shaderErrors, shaderErrors.join('\n')).toEqual([]); // tras recorrer todo el vertido y la canela
  });

  test('portada 3D: axe sin violaciones con el canvas montado', async ({ page }) => {
    await page.goto(CR);
    test.skip(!(await hasWebGL2(page)), 'Sin WebGL2 queda el póster.');
    await expect(page.locator('[data-pour-scene]')).toHaveClass(/is-3d/, { timeout: 20_000 });
    const r = await new AxeBuilder({ page }).include('.hero').withTags(tags).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });

  test('deviceMemory 4 y 4 núcleos (celular bueno con valores redondeados): el 3D sí se monta', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'deviceMemory', { get: () => 4 });
      Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 4 });
    });
    await page.goto(CR);
    test.skip(!(await hasWebGL2(page)), 'Sin WebGL2 queda el póster.');
    await expect(page.locator('[data-pour-scene]')).toHaveClass(/is-3d/, { timeout: 20_000 });
    await expect(page.locator('[data-pour-scene]')).toHaveAttribute('data-pour', /^\d\.\d\d$/);
  });

  test('deviceMemory 2: póster fijo y nunca se pide el chunk 3D', async ({ page }) => {
    const asked = watchChunk(page);
    await page.addInitScript(() => { Object.defineProperty(navigator, 'deviceMemory', { get: () => 2 }); });
    await page.goto(CR, { waitUntil: 'load' });
    await page.waitForTimeout(3_000); // más que el tiempo ocioso del arranque
    await expect(page.locator('[data-pour-scene] canvas')).toHaveCount(0);
    await expect(page.locator('[data-pour-scene]')).not.toHaveClass(/is-3d/);
    await expect(page.locator('[data-pour-scene]')).not.toHaveAttribute('data-pour', /.*/);
    await expect(page.locator('.hero')).toHaveClass(/cr-flat/); // sin 3D tampoco hay tramo fijo
    expect(asked).toEqual([]);
  });

  test('Save-Data: póster fijo y nunca se pide el chunk 3D', async ({ page }) => {
    const asked = watchChunk(page);
    await page.addInitScript(() => { Object.defineProperty(navigator, 'connection', { get: () => ({ saveData: true }) }); });
    await page.goto(CR, { waitUntil: 'load' });
    await page.waitForTimeout(3_000);
    await expect(page.locator('[data-pour-scene] canvas')).toHaveCount(0);
    expect(asked).toEqual([]);
  });

  test('pedido: agregar un producto sube el líquido de la taza del resumen', async ({ page }) => {
    await page.goto(`${CR}/pedido`);
    const liquid = page.locator('.summary .cr-liquid');
    await expect(liquid).toHaveCSS('transform', 'matrix(1, 0, 0, 0, 0, 0)');
    await expect(page.locator('.summary .cup')).toHaveAttribute('data-fill', '0');
    await page.getByRole('button', { name: 'Agregar uno: Espresso' }).click();
    const one = page.locator('.summary .cup');
    await expect(one).not.toHaveAttribute('data-fill', '0');
    await expect(liquid).not.toHaveCSS('transform', 'matrix(1, 0, 0, 0, 0, 0)');
    const before = await one.getAttribute('data-fill');
    await page.getByRole('button', { name: 'Agregar uno: Espresso' }).click();
    await expect(one).not.toHaveAttribute('data-fill', before!);
    for (let i = 0; i < 6; i++) await page.getByRole('button', { name: 'Agregar uno: Chai especiado' }).click();
    await expect(one).toHaveAttribute('data-fill', '1'); // tope: taza llena
  });

  test('menú: vapor solo en bebidas calientes, decorativo y animado con movimiento', async ({ page }) => {
    await page.goto(`${CR}/menu`);
    const espresso = page.locator('.item', { has: page.getByRole('heading', { name: 'Espresso' }) });
    const concha = page.locator('.item', { has: page.getByRole('heading', { name: 'Concha de vainilla' }) });
    const cold = page.locator('.item', { has: page.getByRole('heading', { name: 'Cold brew' }) });
    await expect(espresso.locator('.steam')).toHaveAttribute('aria-hidden', 'true');
    await expect(concha.locator('.steam')).toHaveCount(0);
    await expect(cold.locator('.steam')).toHaveCount(0);
    await expect(espresso.locator('.steam i').first()).toHaveCSS('animation-name', 'cr-wisp');
  });

  test('sin kickers sobre los títulos y la marca «Ejemplo» va dentro del título', async ({ page }) => {
    await page.goto(CR);
    await expect(page.locator('.eyebrow')).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 2, name: /Lo que más se pide/ }).locator('.ejemplo')).toHaveText('Ejemplo');
    await expect(page.getByRole('heading', { level: 2, name: /Visítanos/ }).locator('.ejemplo')).toHaveText('Ejemplo');
  });
});

test.describe('Un cafecito riquito riquito: reduced-motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('póster con el corazón terminado, sin canvas, sin chunk 3D, sin vapor ni transiciones', async ({ page }) => {
    const asked = watchChunk(page);
    await page.goto(CR, { waitUntil: 'load' });
    await page.waitForTimeout(3_000);
    await page.mouse.wheel(0, 500);
    const stage = page.locator('[data-pour-scene]');
    await expect(stage.locator('canvas')).toHaveCount(0);
    await expect(stage).not.toHaveClass(/is-3d/);
    await expect(stage).not.toHaveAttribute('data-pour', /.*/);
    await expect(stage.locator('svg')).toHaveCSS('opacity', '1');
    await expect(stage).not.toHaveCSS('position', 'sticky'); // sin movimiento no hay tramo fijo
    await expect(page.locator('.steam i').first()).toHaveCSS('animation-name', 'none');
    expect(asked).toEqual([]);
    await page.goto(`${CR}/pedido`);
    await expect(page.locator('.summary .cr-liquid')).toHaveCSS('transition-duration', '0s');
  });
});

test.describe('Un cafecito riquito riquito: sin JavaScript', () => {
  test('portada con el póster terminado y contenido a la vista', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto(CR);
    const stage = page.locator('[data-pour-scene]');
    await expect(stage).not.toHaveAttribute('data-pour', /.*/);
    await expect(stage.locator('canvas')).toHaveCount(0);
    await expect(stage.locator('svg')).toBeVisible();
    await expect(stage.locator('svg')).toHaveCSS('opacity', '1');
    await expect(stage.locator('svg [data-dust]')).toHaveCount(1); // corazón con canela, estado final
    await expect(stage).not.toHaveCSS('position', 'sticky'); // sin JS no hay tramo fijo
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('heading', { name: /Lo que más se pide/ })).toBeVisible();
    await page.goto(`${CR}/pedido`);
    // El <noscript> no se pinta con JS apagado en Playwright: solo se comprueba que está en el DOM.
    await expect(page.locator('noscript')).toHaveCount(1);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await ctx.close();
  });
});
