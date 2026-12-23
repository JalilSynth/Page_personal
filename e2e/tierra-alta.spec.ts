import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/**
 * Movimiento de Tierra Alta (2026-12-11): jarrón 3D del hero, visor 3D de las fichas de cerámica (2026-12-13), vuelo al
 * carrito y telar que se dibuja. Ficha: docs/features/2026-12-11-tierra-alta-dinamica.md.
 */
const TA = '/es/muestras/tierra-alta';
const JARRON = `${TA}/producto/jarron-ceniza`;
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const CHUNK = /tierra-alta-pot\.[\w-]+\.js/;

const hasWebGL2 = (page: Page) => page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'));

test.describe('Tierra Alta: movimiento permitido', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('hero: el canvas 3D aparece después de load sobre la ilustración y responde al scroll', async ({ page }) => {
    await page.goto(TA);
    const art = page.locator('[data-hero-pot]');
    // Lo primero que se pinta es la ilustración estática del jarrón terminado.
    await expect(art.locator('svg [data-pot]')).toBeAttached();
    test.skip(!(await hasWebGL2(page)), 'Este navegador no tiene WebGL2: queda la ilustración (correcto).');
    await expect(art.locator('canvas.ta-canvas')).toHaveCount(1, { timeout: 15_000 });
    await expect(art).toHaveClass(/is-3d/, { timeout: 30_000 });
    await expect(art).toHaveAttribute('data-p', '0.000');
    await page.evaluate(() => window.scrollTo(0, 400));
    await expect(art).not.toHaveAttribute('data-p', '0.000');
  });

  test('fichas de cerámica: visor 3D del modelo de Blender (girar, acercar, alejar) con teclado, botones y axe', async ({ page }) => {
    const bad: string[] = [];
    page.on('response', (r) => { if (r.url().includes('/models/tierra-alta/') && !r.ok()) bad.push(r.url()); });
    page.on('console', (m) => { if (/Shader Error/.test(m.text())) bad.push(m.text()); });
    await page.goto(JARRON);
    test.skip(!(await hasWebGL2(page)), 'Sin WebGL2 queda la ilustración estática.');
    const art = page.locator('.pdp .art');
    const visor = page.getByRole('application', { name: 'Modelo 3D de Jarrón Ceniza' });
    await expect(visor).toBeVisible({ timeout: 20_000 });
    await expect(art).toHaveClass(/is-3d/, { timeout: 30_000 });
    const orbit = async () => (await art.getAttribute('data-orbit'))!.split(',').map(Number) as [number, number, number];
    const [t0, p0, z0] = await orbit();
    expect(z0).toBe(1);
    await visor.focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(async () => (await orbit())[0]).toBeLessThan(t0);
    await page.keyboard.press('ArrowUp');
    await expect.poll(async () => (await orbit())[1]).toBeLessThan(p0);
    await page.keyboard.press('+');
    await expect.poll(async () => (await orbit())[2]).toBeLessThan(1);
    await page.keyboard.press('Home');
    await expect.poll(orbit).toEqual([t0, p0, 1]);
    await page.getByRole('button', { name: 'Alejar' }).click();
    await expect.poll(async () => (await orbit())[2]).toBeGreaterThan(1);
    await page.getByRole('button', { name: 'Acercar' }).click();
    await page.getByRole('button', { name: 'Acercar' }).click();
    await expect.poll(async () => (await orbit())[2]).toBeLessThan(1);
    await page.getByRole('button', { name: 'Restablecer vista' }).click();
    await expect.poll(orbit).toEqual([t0, p0, 1]);
    await expect(page.locator('.visor3d__hint')).toContainText('Arrastra');
    const r = await new AxeBuilder({ page }).withTags(tags).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
    expect(bad).toEqual([]);
  });

  test('arrastre y rueda giran y acercan (escritorio)', async ({ page, isMobile }) => {
    test.skip(isMobile, 'En táctil el arrastre vertical desplaza la página.');
    await page.goto(`${TA}/producto/jarra-olivo`);
    test.skip(!(await hasWebGL2(page)), 'Sin WebGL2 queda la ilustración estática.');
    const art = page.locator('.pdp .art');
    await expect(page.getByRole('application', { name: 'Modelo 3D de Jarra Olivo' })).toBeVisible({ timeout: 20_000 });
    await expect(art).toHaveAttribute('data-orbit', /\d/, { timeout: 30_000 }); // el visor ya cargó el modelo y dibujó
    const before = await art.getAttribute('data-orbit');
    const box = (await art.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 120, box.y + box.height / 2 - 40, { steps: 6 });
    await page.mouse.up();
    await expect(art).not.toHaveAttribute('data-orbit', before!);
    const z = async () => Number((await art.getAttribute('data-orbit'))!.split(',')[2]);
    await page.mouse.wheel(0, -300);
    await expect.poll(z).toBeLessThan(1);
  });

  test('las doce piezas traen su modelo de Blender y todos sus archivos existen', async ({ page }) => {
    const slugs = ['jarron-ceniza', 'cuenco-maiz', 'plato-sol-bajo', 'jarra-olivo', 'taza-barro-par', 'mantel-surco', 'rebozo-alba',
      'tapete-rombos', 'funda-aurora', 'camino-trama', 'canasta-palma', 'charola-carrizo'];
    for (const slug of slugs) {
      await page.goto(`${TA}/producto/${slug}`);
      await expect(page.locator('.pdp .art')).toHaveAttribute('data-model', slug);
      for (const f of [`${slug}.glb`, `${slug}.webp`, `${slug}-n.webp`, `${slug}-r.webp`]) {
        expect((await page.request.get(`/models/tierra-alta/v1/${f}`)).ok(), f).toBe(true);
      }
    }
  });

  test('textil: el rebozo se carga con su vara y se puede girar', async ({ page }) => {
    const bad: string[] = [];
    page.on('console', (m) => { if (/Shader Error|tierra-alta:/.test(m.text())) bad.push(m.text()); });
    await page.goto(`${TA}/producto/rebozo-alba`);
    test.skip(!(await hasWebGL2(page)), 'Sin WebGL2 queda la ilustración estática.');
    const visor = page.getByRole('application', { name: 'Modelo 3D de Rebozo Alba' });
    await expect(visor).toBeVisible({ timeout: 20_000 });
    const art = page.locator('.pdp .art');
    await expect(art).toHaveAttribute('data-orbit', /\d/, { timeout: 30_000 }); // el visor ya cargó el modelo y dibujó
    const before = await art.getAttribute('data-orbit');
    await visor.focus();
    await page.keyboard.press('ArrowLeft');
    await expect(art).not.toHaveAttribute('data-orbit', before!);
    expect(bad).toEqual([]);
  });

  test('catálogo: cada tarjeta muestra la foto del modelo 3D (AVIF/WebP) y todas existen', async ({ page }) => {
    await page.goto(TA);
    const imgs = page.locator('.pcard .art img');
    await expect(imgs).toHaveCount(12);
    await expect(page.locator('.pcard .art svg')).toHaveCount(0);
    for (const src of await imgs.evaluateAll((els) => els.map((e) => (e as HTMLImageElement).getAttribute('src')!))) {
      expect((await page.request.get(src)).ok(), src).toBe(true);
      expect((await page.request.get(src.replace('-800.webp', '-400.avif'))).ok()).toBe(true);
    }
    await expect(page.getByRole('img', { name: 'Foto de Canasta Palma' })).toBeAttached();
  });

  test('poca memoria (deviceMemory 2): se queda la ilustración, sin pedir el visor', async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(navigator, 'deviceMemory', { get: () => 2 }));
    const asked: string[] = [];
    page.on('request', (r) => { if (/tierra-alta-visor|models\/tierra-alta/.test(r.url())) asked.push(r.url()); });
    await page.goto(JARRON, { waitUntil: 'load' });
    await page.waitForTimeout(2_500);
    await expect(page.locator('.visor3d')).toHaveCount(0);
    await expect(page.getByRole('img', { name: 'Foto de Jarrón Ceniza' })).toBeVisible();
    expect(asked).toEqual([]);
  });

  test('agregar al carrito: la miniatura vuela al carrito y el contador sube', async ({ page }) => {
    await page.goto(JARRON);
    const count = page.locator('[data-cart-count]');
    await expect(count).toContainText('0');
    await page.getByRole('button', { name: 'Agregar al carrito' }).click();
    await expect(page.locator('.ta-fly')).toHaveCount(1);
    await expect(page.locator('.ta-fly')).toHaveAttribute('aria-hidden', 'true');
    await expect(count).toContainText('1');
    // El vuelo dura 0.5 s, pero en un runner sin GPU y cargado de visores 3D los cuadros se atrasan varios segundos.
    await expect(page.locator('.ta-fly')).toHaveCount(0, { timeout: 15_000 });
    await page.getByRole('button', { name: 'Agregar al carrito' }).click();
    await expect(count).toContainText('2');
  });

  test('textiles: el patrón de telar se dibuja al entrar en pantalla y termina en dashoffset 0', async ({ page }) => {
    await page.goto(TA);
    const weave = page.locator('svg.weave');
    await expect(weave).toHaveAttribute('data-draw', 'ready');
    await weave.scrollIntoViewIfNeeded();
    // El IntersectionObserver puede tardar más de 5 s en un runner de CI cargado.
    await expect(weave).toHaveAttribute('data-draw', 'go', { timeout: 15_000 });
    await expect.poll(
      () => weave.evaluate((svg) => Math.max(...[...svg.querySelectorAll('.draw')].map((e) => Math.abs(parseFloat(getComputedStyle(e).strokeDashoffset) || 0)))),
      { timeout: 6_000 },
    ).toBe(0);
  });

  test('sin kickers sobre los encabezados y «Ejemplo» dentro del h2 de opiniones', async ({ page }) => {
    await page.goto(TA);
    await expect(page.locator('.eyebrow')).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 2, name: /Lo que dirían quienes compran/ }).locator('.ejemplo')).toHaveText('Ejemplo');
  });
});

test.describe('Tierra Alta: reduced-motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('hero e ilustración estática, sin pedir el chunk 3D', async ({ page }) => {
    const asked: string[] = [];
    page.on('request', (r) => { if (CHUNK.test(r.url())) asked.push(r.url()); });
    await page.goto(TA, { waitUntil: 'load' });
    await page.waitForTimeout(2_500); // más que el tiempo ocioso del arranque
    await expect(page.locator('[data-hero-pot] canvas')).toHaveCount(0);
    await expect(page.locator('[data-hero-pot] svg')).toBeVisible();
    await expect(page.locator('[data-hero-pot]')).not.toHaveClass(/is-3d/);
    expect(asked).toEqual([]);
  });

  test('la ficha conserva el visor 3D (solo se mueve si el usuario lo mueve)', async ({ page }) => {
    await page.goto(JARRON);
    test.skip(!(await hasWebGL2(page)), 'Sin WebGL2 queda la ilustración estática.');
    await expect(page.getByRole('application', { name: 'Modelo 3D de Jarrón Ceniza' })).toBeVisible({ timeout: 20_000 });
    await expect(page.locator('.pdp .art')).toHaveAttribute('data-orbit', /\d/, { timeout: 30_000 });
    const before = await page.locator('.pdp .art').getAttribute('data-orbit');
    await page.waitForTimeout(800);
    await expect(page.locator('.pdp .art')).toHaveAttribute('data-orbit', before!);
  });

  test('vuelo omitido pero el contador sube; telar completo desde el inicio', async ({ page }) => {
    await page.goto(JARRON);
    await page.getByRole('button', { name: 'Agregar al carrito' }).click();
    await expect(page.locator('[data-cart-count]')).toContainText('1');
    await expect(page.locator('.ta-fly')).toHaveCount(0);
    await page.goto(TA);
    const weave = page.locator('svg.weave');
    await expect(weave).not.toHaveAttribute('data-draw', /.+/);
    const off = await weave.locator('.draw').first().evaluate((e) => parseFloat(getComputedStyle(e).strokeDashoffset) || 0);
    expect(off).toBe(0);
  });
});

test.describe('Tierra Alta: sin JavaScript', () => {
  test('todo el contenido visible en su estado final', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto(TA);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('img', { name: /jarrón de barro terminado sobre el torno/ })).toBeVisible();
    await expect(page.locator('[data-hero-pot] canvas')).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 2, name: 'Textiles de telar, hilo por hilo' })).toBeVisible();
    await expect(page.getByRole('img', { name: /Patrón de telar/ })).toBeVisible();
    await expect(page.locator('svg.weave')).not.toHaveAttribute('data-draw', /.+/);
    await expect(page.locator('[data-product]')).toHaveCount(12);
    await page.goto(JARRON);
    await expect(page.getByRole('img', { name: 'Foto de Jarrón Ceniza' })).toBeVisible();
    await expect(page.getByRole('slider')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Agregar al carrito' })).toBeVisible();
    await ctx.close();
  });
});
