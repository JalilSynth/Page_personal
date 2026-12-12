import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';

/**
 * Movimiento sobrio de «Rivera & Ochoa»: barras de la calculadora, línea de tiempo del proceso y entrada de las
 * tarjetas del blog. Cubre el estado animado, reduced-motion y sin JS (donde todo debe verse en su estado final).
 * Maqueta 3D (2026-12-12): hero y gráficas de la calculadora; ficha docs/features/2026-12-12-rivera-ochoa-3d.md.
 */
const RO = '/es/muestras/rivera-ochoa';
/** Chunks de la maqueta 3D (la escena y el three.js que comparte con las otras demos 3D). */
const CHUNK3D = /\/(rivera-ochoa-chart|WebGLRenderer)\.[\w-]+\.js/;
const hasWebGL2 = (page: Page) => page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'));
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

/** Escala vertical actual de un elemento (lee el transform calculado, así sigue la transición). */
const scaleY = (el: Locator) => el.evaluate((n) => new DOMMatrix(getComputedStyle(n).transform).d);
const transformOf = (el: Locator) => el.evaluate((n) => getComputedStyle(n).transform);
const IDENT = 'matrix(1, 0, 0, 1, 0, 0)';

async function calcIva(page: Page, ventas: string, compras: string) {
  await page.getByLabel(/Ventas del periodo/).fill(ventas);
  await page.getByLabel(/Compras y gastos/).fill(compras);
  await page.getByRole('button', { name: 'Calcular IVA de ejemplo' }).click();
}
/** Pone el bloque con su borde superior a una fracción de la altura de la ventana. */
const placeAt = (loc: Locator, frac: number) => loc.evaluate((n, f) => window.scrollTo(0, n.getBoundingClientRect().top + window.scrollY - window.innerHeight * f), frac);

/** Deja el final del bloque a 30 % de la altura de la ventana (la línea de tiempo ya pasó por completo). */
const placeEnd = (loc: Locator) => loc.evaluate((n) => { const r = n.getBoundingClientRect(); window.scrollTo(0, r.bottom + window.scrollY - window.innerHeight * 0.3); });

test.describe('Rivera & Ochoa: maqueta 3D', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('hero: el canvas se funde sobre el póster y el scroll cambia data-progress', async ({ page }) => {
    await page.goto(RO);
    const art = page.locator('[data-ro-chart]');
    // Lo primero que se pinta es el póster SVG del estado final.
    await expect(art.locator('svg.ro-poster')).toBeAttached();
    test.skip(!(await hasWebGL2(page)), 'Sin WebGL2 queda el póster (correcto).');
    await expect(art.locator('canvas.ro-canvas')).toHaveCount(1, { timeout: 15_000 });
    await expect(art.locator('canvas.ro-canvas')).toHaveAttribute('aria-hidden', 'true');
    await expect(art).toHaveClass(/is-3d/);
    await expect(art).toHaveAttribute('data-progress', '0.000');
    await page.evaluate(() => window.scrollTo(0, 300));
    await expect(art).not.toHaveAttribute('data-progress', '0.000');
    const r = await new AxeBuilder({ page }).withTags(tags).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });

  test('calculadora: la gráfica pasa a 3D y las barras 2D siguen debajo con sus valores', async ({ page }) => {
    await page.goto(`${RO}/calculadora`);
    test.skip(!(await hasWebGL2(page)), 'Sin WebGL2 quedan las barras 2D (correcto).');
    await calcIva(page, '100000', '40000');
    const fig = page.locator('.calc').nth(1).locator('[data-bars]');
    await expect(fig).toHaveClass(/is-3d/, { timeout: 15_000 });
    await expect(fig.locator('canvas.bars__canvas')).toHaveCount(1);
    await expect(fig.locator('.bars__plot')).toHaveAttribute('aria-hidden', 'true');
    await expect(fig).toHaveAttribute('data-ratios', '1.0000,0.4000,0.6000');
    await calcIva(page, '100000', '80000');
    await expect(fig).toHaveAttribute('data-ratios', '1.0000,0.8000,0.2000');
    await expect.poll(() => scaleY(fig.locator('[data-bar="acreditable"]'))).toBeCloseTo(0.8, 2);
    await expect(fig.locator('figcaption')).toContainText('$12,800.00 MXN');
  });

  test('deviceMemory 4 y 4 núcleos: la maqueta 3D se monta igual', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, 'deviceMemory', { get: () => 4, configurable: true });
      Object.defineProperty(Navigator.prototype, 'hardwareConcurrency', { get: () => 4, configurable: true });
    });
    await page.goto(RO);
    test.skip(!(await hasWebGL2(page)), 'Sin WebGL2 queda el póster (correcto).');
    await expect(page.locator('[data-ro-chart] canvas.ro-canvas')).toHaveCount(1, { timeout: 15_000 });
    await expect(page.locator('[data-ro-chart]')).toHaveClass(/is-3d/);
  });

  test('deviceMemory 2: póster fijo y el chunk 3D nunca se pide', async ({ page }) => {
    const asked: string[] = [];
    page.on('request', (r) => { if (CHUNK3D.test(r.url())) asked.push(r.url()); });
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, 'deviceMemory', { get: () => 2, configurable: true });
    });
    await page.goto(RO, { waitUntil: 'load' });
    await page.waitForTimeout(2_500); // más que el tiempo ocioso del arranque
    await expect(page.locator('[data-ro-chart] canvas')).toHaveCount(0);
    await expect(page.locator('[data-ro-chart]')).not.toHaveClass(/is-3d/);
    await expect(page.locator('[data-ro-chart] svg.ro-poster')).toBeVisible();
    expect(asked).toEqual([]);
  });

  test.describe('prefers-reduced-motion', () => {
    test.use({ reducedMotion: 'reduce' });
    test('póster fijo en el hero, barras 2D en la calculadora y el chunk 3D nunca se pide', async ({ page }) => {
      const asked: string[] = [];
      page.on('request', (r) => { if (CHUNK3D.test(r.url())) asked.push(r.url()); });
      await page.goto(RO, { waitUntil: 'load' });
      await page.waitForTimeout(2_500);
      await expect(page.locator('[data-ro-chart] canvas')).toHaveCount(0);
      await expect(page.locator('[data-ro-chart]')).not.toHaveClass(/is-3d/);
      await expect(page.locator('[data-ro-chart]')).not.toHaveAttribute('data-progress', /.*/);
      await expect(page.locator('[data-ro-chart] svg.ro-poster')).toBeVisible();
      await page.goto(`${RO}/calculadora`, { waitUntil: 'load' });
      await page.waitForTimeout(2_500);
      await calcIva(page, '100000', '40000');
      const fig = page.locator('.calc').nth(1).locator('[data-bars]');
      await expect.poll(() => scaleY(fig.locator('[data-bar="acreditable"]'))).toBeCloseTo(0.4, 2);
      await expect(fig.locator('canvas')).toHaveCount(0);
      await expect(fig).not.toHaveClass(/is-3d/);
      expect(asked).toEqual([]);
    });
  });
});

test.describe('Rivera & Ochoa dinámica', () => {
  test('calculadora: al cambiar un valor cambia el transform de las barras y hay texto equivalente', async ({ page }) => {
    await page.goto(`${RO}/calculadora`);
    await calcIva(page, '100000', '40000');
    const iva = page.locator('.calc').nth(1);
    const acred = iva.locator('[data-bar="acreditable"]');
    await expect(iva.locator('[data-bars] .bars__plot')).toHaveAttribute('aria-hidden', 'true');
    await expect.poll(() => scaleY(iva.locator('[data-bar="trasladado"]'))).toBeCloseTo(1, 2);
    await expect.poll(() => scaleY(acred)).toBeCloseTo(0.4, 2);
    await expect(acred).toHaveCSS('transform-origin', /px 112px$/); // origen abajo: la pista mide 7 rem
    const before = await transformOf(acred);
    await calcIva(page, '100000', '80000');
    await expect.poll(() => scaleY(acred)).toBeCloseTo(0.8, 2);
    expect(await transformOf(acred)).not.toBe(before);
    await expect.poll(() => scaleY(iva.locator('[data-bar="saldo"]'))).toBeCloseTo(0.2, 2);
    // Texto alternativo visible con las cifras (las barras son decorativas).
    await expect(iva.locator('figcaption')).toContainText('Gráfica de ejemplo');
    await expect(iva.locator('figcaption')).toContainText('$12,800.00 MXN');
    // ISR: una cifra chica no desaparece (mínimo visible) y el ingreso llena la pista.
    await page.getByLabel(/Ingresos cobrados/).fill('45,000');
    await page.getByRole('button', { name: 'Calcular ISR de ejemplo' }).click();
    const isr = page.locator('.calc').first();
    await expect.poll(() => scaleY(isr.locator('[data-bar="ingreso"]'))).toBeCloseTo(1, 2);
    await expect.poll(() => scaleY(isr.locator('[data-bar="isr"]'))).toBeGreaterThan(0.02);
    await expect(isr.locator('figcaption')).toContainText('$495.00 MXN');
  });

  test('calculadora con resultados y gráfica: axe AA', async ({ page }) => {
    await page.goto(`${RO}/calculadora`);
    await page.getByLabel(/Ingresos cobrados/).fill('45000');
    await page.getByRole('button', { name: 'Calcular ISR de ejemplo' }).click();
    await calcIva(page, '100000', '40000');
    await expect(page.locator('.calc').nth(1).locator('figcaption')).toContainText('$9,600.00 MXN');
    await page.waitForTimeout(500); // que termine la transición antes de medir contraste
    const r = await new AxeBuilder({ page }).withTags(tags).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });

  test('proceso: la línea de tiempo avanza con el scroll y marca los pasos', async ({ page }) => {
    await page.goto(RO);
    const tl = page.locator('[data-timeline]');
    const fill = tl.locator('[data-timeline-fill]');
    const steps = tl.locator('.steps li');
    await expect(steps).toHaveCount(4);
    // Bajo el pliegue: el script pone el estado previo (línea en 0, ningún paso marcado).
    await expect(steps.first()).toHaveAttribute('data-reached', 'false');
    const start = await transformOf(fill);
    await placeAt(tl, 0.6);
    await expect.poll(() => transformOf(fill)).not.toBe(start);
    await expect(steps.first()).toHaveAttribute('data-reached', 'true');
    const mid = await transformOf(fill);
    await placeEnd(tl);
    await expect.poll(() => transformOf(fill)).not.toBe(mid);
    await expect(tl.locator('.steps li[data-reached="true"]')).toHaveCount(4);
    // Contenido siempre legible: los títulos de los pasos están visibles en todo momento.
    await expect(tl.getByRole('heading', { level: 3 }).first()).toBeVisible();
    // Las dos primeras partes del movimiento no dejan violaciones de axe.
    const r = await new AxeBuilder({ page }).withTags(tags).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });

  test('blog: las tarjetas bajo el pliegue entran una vez, sin dejar el texto en opacity 0', async ({ page }) => {
    await page.goto(RO);
    const last = page.locator('.post').last();
    await expect(last).toHaveAttribute('data-enter', 'pre');
    await expect(last).toBeAttached();
    // El texto nunca baja de opacity 1: el fade lo hace una cubierta del color de la página.
    await expect(last.locator('h3')).toHaveCSS('opacity', '1');
    await placeAt(last, 0.4);
    await expect(last).toHaveAttribute('data-enter', 'in');
    await expect.poll(() => transformOf(last)).toBe('none');
    // Una vez: al volver arriba y abajo no regresa al estado previo.
    await page.evaluate(() => window.scrollTo(0, 0));
    await placeAt(last, 0.4);
    await expect(last).toHaveAttribute('data-enter', 'in');
  });

  test.describe('prefers-reduced-motion', () => {
    test.use({ reducedMotion: 'reduce' });
    test('inicio: estado final sin animación', async ({ page }) => {
      await page.goto(RO);
      await expect(page.locator('[data-enter]')).toHaveCount(0);
      await expect(page.locator('.steps li[data-reached]')).toHaveCount(0);
      await expect(page.locator('[data-timeline-fill]')).toHaveCSS('transform', IDENT);
      await expect(page.locator('.post').last()).toHaveCSS('transform', 'none');
      await expect(page.locator('.post').last()).toBeVisible();
    });
    test('calculadora: la barra aparece directo en su altura final', async ({ page }) => {
      await page.goto(`${RO}/calculadora`);
      await calcIva(page, '100000', '40000');
      const bar = page.locator('.calc').nth(1).locator('[data-bar="acreditable"]');
      await expect(bar).toHaveCSS('transition-duration', /^0(\.0+1)?s$/);
      await expect.poll(() => scaleY(bar)).toBeCloseTo(0.4, 2);
    });
  });

  test.describe('sin JavaScript', () => {
    test.use({ javaScriptEnabled: false });
    test('inicio: proceso y blog visibles en su estado final', async ({ page }) => {
      await page.goto(RO);
      await expect(page.locator('.steps li')).toHaveCount(4);
      for (const li of await page.locator('.steps li').all()) await expect(li).toBeVisible();
      await expect(page.locator('.steps li').first().getByRole('heading', { level: 3 })).toBeVisible();
      await expect(page.locator('[data-timeline-fill]')).toHaveCSS('transform', IDENT);
      await expect(page.locator('[data-enter]')).toHaveCount(0);
      await expect(page.locator('.post')).toHaveCount(3);
      for (const post of await page.locator('.post').all()) {
        await expect(post).toBeVisible();
        await expect(post).toHaveCSS('transform', 'none');
        await expect(post.getByRole('heading', { level: 3 })).toBeVisible();
      }
    });
    test('inicio: el póster de la maqueta se ve y no hay canvas', async ({ page }) => {
      await page.goto(RO);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(page.locator('[data-ro-chart] svg.ro-poster')).toBeVisible();
      await expect(page.locator('[data-ro-chart] canvas')).toHaveCount(0);
      await expect(page.locator('[data-ro-chart]')).not.toHaveClass(/is-3d/);
    });
    test('blog: las tarjetas se ven completas', async ({ page }) => {
      await page.goto(`${RO}/blog`);
      await expect(page.locator('.post')).toHaveCount(3);
      await expect(page.locator('.post').last()).toBeVisible();
      await expect(page.locator('.post').last()).toHaveCSS('transform', 'none');
    });
    test('calculadora: avisa que necesita JavaScript y el contenido sigue ahí', async ({ page }) => {
      await page.goto(`${RO}/calculadora`);
      // <noscript> se parsea como con JS bajo Playwright (sin JS es por CDP): basta con que venga en el HTML
      await expect(page.locator('noscript')).not.toHaveCount(0);
      await expect(page.locator('section.rates tbody tr')).toHaveCount(5);
      await expect(page.getByRole('heading', { name: 'ISR mensual en RESICO' })).toBeVisible();
    });
  });
});
