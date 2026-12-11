import { expect, test } from '@playwright/test';

const CR = '/es/muestras/cafecito-riquito';

test.describe('Un cafecito riquito riquito: movimiento', () => {
  test('portada: bajar por ella cambia el avance de la leche (scrub) y llega al corazón', async ({ page }) => {
    await page.goto(CR);
    const scene = page.locator('[data-pour-scene]');
    // El chunk se carga tras load + idle: al montarse deja el avance en data-pour.
    await expect(scene).toHaveAttribute('data-pour', /^\d\.\d\d$/, { timeout: 15_000 });
    await expect(scene).toHaveAttribute('data-pour', '0.00');
    const heart = scene.locator('[data-pr="heart-line"]');
    await expect(heart).toHaveCSS('stroke-dashoffset', '1px'); // sin leche todavía: corazón sin trazar (pathLength 1)
    await page.mouse.wheel(0, 200);
    await expect.poll(async () => Number(await scene.getAttribute('data-pour'))).toBeGreaterThan(0);
    const mid = Number(await scene.getAttribute('data-pour'));
    await page.mouse.wheel(0, 300);
    await expect.poll(async () => Number(await scene.getAttribute('data-pour'))).toBeGreaterThan(mid);
    // en celular la portada es más alta: seguimos bajando a pasos hasta terminar el vertido
    await expect
      .poll(async () => {
        const v = Number(await scene.getAttribute('data-pour'));
        if (v < 1) await page.mouse.wheel(0, 150);
        return v;
      }, { timeout: 10_000 })
      .toBe(1);
    await expect(heart).toHaveCSS('stroke-dashoffset', '0px');
    await expect(scene.locator('[data-pr="jug"]')).toHaveCSS('opacity', '0');
    await page.mouse.wheel(0, -2000);
    await expect(scene).toHaveAttribute('data-pour', '0.00');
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

  test('reduced-motion: estado final, sin chunk animado, sin vapor ni transiciones', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(CR);
    const scene = page.locator('[data-pour-scene]');
    await page.waitForLoadState('load');
    await page.mouse.wheel(0, 500);
    await expect(scene).not.toHaveAttribute('data-pour', /.*/);
    await expect(scene.locator('[data-pr="heart-line"]')).toHaveCSS('stroke-dashoffset', '0px');
    await expect(scene.locator('[data-pr="heart-fill"]')).toHaveCSS('opacity', '1');
    await expect(scene.locator('[data-pr="stream"]')).toHaveAttribute('stroke-dashoffset', '-1');
    await expect(page.locator('.steam i').first()).toHaveCSS('animation-name', 'none');
    await page.goto(`${CR}/pedido`);
    await expect(page.locator('.summary .cr-liquid')).toHaveCSS('transition-duration', '0s');
  });

  test('sin JS: portada con el latte art terminado y contenido a la vista', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto(CR);
    const scene = page.locator('[data-pour-scene]');
    await expect(scene).not.toHaveAttribute('data-pour', /.*/);
    await expect(scene.locator('[data-pr="heart-line"]')).toHaveCSS('stroke-dashoffset', '0px');
    await expect(scene.locator('[data-pr="heart-fill"]')).toHaveCSS('opacity', '1');
    await expect(scene.locator('[data-pr="stream"]')).toHaveAttribute('stroke-dashoffset', '-1');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('heading', { name: /Lo que más se pide/ })).toBeVisible();
    await page.goto(`${CR}/pedido`);
    // El <noscript> no se pinta con JS apagado en Playwright: solo se comprueba que está en el DOM.
    await expect(page.locator('noscript')).toHaveCount(1);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await ctx.close();
  });

  test('sin kickers sobre los títulos y la marca «Ejemplo» va dentro del título', async ({ page }) => {
    await page.goto(CR);
    await expect(page.locator('.eyebrow')).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 2, name: /Lo que más se pide/ }).locator('.ejemplo')).toHaveText('Ejemplo');
    await expect(page.getByRole('heading', { level: 2, name: /Visítanos/ }).locator('.ejemplo')).toHaveText('Ejemplo');
  });
});
