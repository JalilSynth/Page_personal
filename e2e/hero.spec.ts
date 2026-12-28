import { readFileSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { expect, test, type Page } from '@playwright/test';

// Estas pruebas son de la escena (física, cámara, etiquetas), no del cielo ni de los modelos: sin el
// KTX2 del cielo ni el GLB de los asteroides, que falla en silencio por diseño. Con SwiftShader (GPU por software) y varios
// navegadores a la vez, subir el cubemap satura la CPU. El cielo se prueba en sky.spec.ts.
test.beforeEach(async ({ page }) => {
  await page.route('**/sky/v1/*.ktx2', (r) => r.abort());
  // Asteroides de Blender (se prueban en rocks.spec.ts): la petición se queda sin respuesta. Abortarla
  // dejaría un «Failed to load resource» en la consola, que watchErrors cuenta como error.
  await page.route('**/models/**/*.glb', () => {});
  // Texturas de los planetas (se prueban en planets.spec.ts): igual, sin respuesta.
  await page.route('**/planets/v1/*.ktx2', () => {});
});

/**
 * Póster (foto fija desde 2026-12-15): en móvil la escena espera al primer gesto (o ~4 s). Las pruebas que
 * necesitan la escena mandan un gesto que no mueve nada (una tecla) en vez de esperar.
 */
const wake = (page: Page) => page.keyboard.press('Shift');

test('chunk 3D principal ≤ 150 KB gz (tope subido por Jalil el 2026-12-10; antes 140)', () => {
  const dir = 'dist/_astro';
  const f = readdirSync(dir).find((n) => /^hero\.[\w-]+\.js$/.test(n));
  expect(f, 'falta el chunk hero en dist/_astro (corre npm run build)').toBeTruthy();
  expect(gzipSync(readFileSync(`${dir}/${f}`), { level: 9 }).length).toBeLessThanOrEqual(150 * 1024);
});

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
  page.evaluate(() => parseFloat(document.querySelector<HTMLElement>('[data-hero]')!.dataset.p || '0'));

test('la escena 3D arranca sobre el póster y no hay errores', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/?still=1');
  await wake(page);
  await expect(page.locator('[data-hero]')).toHaveClass(/is-live/, { timeout: 15_000 });
  await expect(page.locator('[data-poster]')).toBeVisible();
  await expect(page.locator('[data-r="bodies"]')).not.toHaveText('—');
  expect(errors).toEqual([]);
});

// Póster (2026-12-15): foto fija de la escena actual (scripts/hero-still.mjs), la de móvil en pantallas < 768 px.
test('el póster es la foto de la escena y se funde cuando entra el canvas', async ({ page, isMobile }) => {
  await page.goto('/?still=1');
  const img = page.locator('[data-poster-img]');
  await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0), { timeout: 15_000 }).toBe(true);
  const src = await img.evaluate((i: HTMLImageElement) => new URL(i.currentSrc).pathname);
  expect(src).toMatch(isMobile ? /^\/hero\/v\d+\/scene-m-\d+\.webp$/ : /^\/hero\/v\d+\/scene-\d+\.webp$/);
  await wake(page);
  await expect(page.locator('[data-hero]')).toHaveClass(/is-live/, { timeout: 15_000 });
  await expect.poll(() => page.locator('[data-poster]').evaluate((e) => getComputedStyle(e).opacity)).toBe('0');
});

test('si la foto del póster no carga, vuelve el SVG de siempre', async ({ page }) => {
  await page.route('**/hero/v*/*.webp', (r) => r.abort());
  const svgImg = page.waitForRequest((r) => r.url().endsWith('/sky/v1/poster-1920.webp'));
  await page.goto('/?still=1');
  await expect(page.locator('[data-poster]')).toHaveClass(/is-failed/);
  await expect(page.locator('[data-poster]')).toBeHidden();
  await expect(page.locator('svg[data-poster-svg]')).toBeVisible();
  await svgImg;
});

test('móvil: la escena espera al primer gesto (antes, solo el póster); escritorio: arranca sola', async ({ page, isMobile }) => {
  const chunk: string[] = [];
  page.on('request', (r) => { if (/\/_astro\/hero\.[\w-]+\.js$/.test(r.url())) chunk.push(r.url()); });
  await page.goto('/?still=1');
  const hero = page.locator('[data-hero]');
  await expect(page.locator('[data-poster]')).toBeVisible();
  if (!isMobile) {
    await expect(hero).not.toHaveAttribute('data-deferred', /./);
    await expect(hero).toHaveClass(/is-live/, { timeout: 15_000 });
    return;
  }
  await expect(hero).toHaveAttribute('data-deferred', '1');
  // sin gesto, nada de la escena antes de DEFER_MS (4 s desde el arranque; bajo carga el póster puede tardar)
  const t = await page.evaluate(() => performance.now());
  if (t < 3500) await page.waitForTimeout(3500 - t);
  expect(chunk).toEqual([]);
  await expect(hero).not.toHaveClass(/is-live/);
  const box = (await page.locator('.hero__stage').boundingBox())!;
  await page.touchscreen.tap(box.x + box.width / 2, box.y + 40);
  await expect(hero).toHaveClass(/is-live/, { timeout: 15_000 });
  expect(chunk.length).toBe(1);
});

test('el cursor mueve la lectura HUD', async ({ page, isMobile }) => {
  test.skip(isMobile, 'sin cursor en táctil');
  await page.goto('/?still=1');
  await wake(page);
  await expect(page.locator('[data-hero]')).toHaveClass(/is-live/, { timeout: 15_000 });
  const box = (await page.locator('.hero__stage').boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.8, box.y + box.height * 0.8);
  await expect(page.locator('[data-r="nearest"]')).toHaveText(/u$/, { timeout: 5_000 });
  await page.screenshot({ path: 'test-results/hero-desktop.png' });
});

test('clic o toque en el Sol: una reacción, con cooldown; la placa del texto no la dispara', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/?still=1');
  await wake(page);
  const hero = page.locator('[data-hero]');
  await expect(hero).toHaveClass(/is-live/, { timeout: 15_000 });
  await expect(hero).toHaveAttribute('data-sun', /\d/);
  const [sx, sy, pr] = (await hero.getAttribute('data-sun'))!.split(',').map(Number) as [number, number, number];
  const c = (await page.locator('[data-hero-canvas]').boundingBox())!;
  // la placa y sus botones tienen prioridad
  const title = (await page.locator('.hero__plate h1').boundingBox())!; // el texto, no un botón: navegaría
  await page.mouse.click(title.x + title.width / 2, title.y + title.height / 2);
  await expect(hero).not.toHaveAttribute('data-sun-reaction', /./);
  // fuera del disco no pasa nada
  await page.mouse.click(c.x + sx + pr * 2.2, c.y + sy);
  await expect(hero).not.toHaveAttribute('data-sun-reaction', /./);
  // en el disco: reacción (cerca del limbo sale además una CME)
  await page.mouse.click(c.x + sx + pr * 0.85, c.y + sy);
  await expect(hero).toHaveAttribute('data-sun-reaction', '1');
  await page.mouse.click(c.x + sx, c.y + sy); // dentro del cooldown
  await page.waitForTimeout(300);
  await expect(hero).toHaveAttribute('data-sun-reaction', '1');
  await page.waitForTimeout(1600);
  await page.mouse.click(c.x + sx, c.y + sy);
  await expect(hero).toHaveAttribute('data-sun-reaction', '2');
  expect(errors).toEqual([]);
});

test('scroll de ida y vuelta: la cámara se aleja hasta los 8 planetas, las rocas se detienen y todo se revierte', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/?still=1');
  await wake(page);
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
  // 15 s: las etiquetas llegan con el chunk del alejamiento (primer scroll); con SwiftShader y
  // la suite en paralelo, 5 s no siempre alcanzan.
  await expect(labels).toBeVisible({ timeout: 15_000 });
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
  await wake(page);
  await expect(page.locator('[data-hero]')).toHaveClass(/is-live/, { timeout: 15_000 });
  // Suma y, si falla, qué se movió (para diagnosticar en CI).
  const { cls, shifts } = await page.evaluate(
    () =>
      new Promise<{ cls: number; shifts: string[] }>((done) => {
        let v = 0;
        const shifts: string[] = [];
        type Src = { node?: Node | null; previousRect: DOMRectReadOnly; currentRect: DOMRectReadOnly };
        const name = (n?: Node | null) => (n instanceof Element ? `${n.tagName.toLowerCase()}${n.id ? '#' + n.id : ''}.${[...n.classList].join('.')}` : String(n?.nodeName));
        const r = (x: DOMRectReadOnly) => `${Math.round(x.x)},${Math.round(x.y)} ${Math.round(x.width)}x${Math.round(x.height)}`;
        new PerformanceObserver((l) => {
          for (const e of l.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean; sources?: Src[] })[]) {
            if (e.hadRecentInput) continue;
            v += e.value;
            shifts.push(`${Math.round(e.startTime)}ms ${e.value.toFixed(4)}: ${(e.sources ?? []).map((s) => `${name(s.node)} ${r(s.previousRect)} -> ${r(s.currentRect)}`).join(' | ')}`);
          }
        }).observe({ type: 'layout-shift', buffered: true });
        setTimeout(() => done({ cls: v, shifts }), 500);
      }),
  );
  expect(cls, shifts.join(' ; ')).toBeLessThan(0.01);
});

for (const [path, neptune] of [['/', 'NEPTUNE'], ['/es/', 'NEPTUNO'], ['/pt/', 'NETUNO'], ['/fr/', 'NEPTUNE'], ['/de/', 'NEPTUN']] as const) {
  test(`etiquetas de los planetas en ${path}`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(`${path}?still=1`);
    await wake(page);
    await expect(page.locator('[data-hero]')).toHaveClass(/is-live/, { timeout: 15_000 });
    await page.evaluate((y) => scrollTo(0, y), await run(page));
    await expect(page.locator('.hero__labels text', { hasText: new RegExp(`^${neptune}$`) })).toBeVisible({ timeout: 15_000 }); // ver arriba
    // el póster sin WebGL lleva los mismos nombres
    await expect(page.locator('.poster--all text', { hasText: new RegExp(`^${neptune}$`) }).first()).toHaveCount(1);
    expect(errors).toEqual([]);
  });
}

test.describe('con prefers-reduced-motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('la escena se ve congelada en la vista de los 8 planetas: un solo cuadro, sin pista de scroll', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/');
    const hero = page.locator('[data-hero]');
    await expect(hero).toHaveClass(/is-live/, { timeout: 15_000 });
    await expect(hero).toHaveClass(/is-frozen/);
    // el Sol no reacciona al clic (sin animación)
    const c = (await page.locator('[data-hero-canvas]').boundingBox())!;
    const sun = await hero.getAttribute('data-sun');
    if (sun) {
      const [sx, sy] = sun.split(',').map(Number) as [number, number];
      await page.mouse.click(c.x + sx, c.y + sy);
      await expect(hero).not.toHaveAttribute('data-sun-reaction', /./);
    }
    await expect(page.locator('.hero__hud .live').first()).toBeHidden();
    // los 8 planetas con su etiqueta, sin tapar el texto
    await expect(page.locator('.hero__labels g:visible text')).toHaveCount(8);
    const plate = (await page.locator('.hero__plate').boundingBox())!;
    for (const t of await page.locator('.hero__labels text').all()) {
      const b = (await t.boundingBox())!;
      const hit = b.x < plate.x + plate.width && plate.x < b.x + b.width && b.y < plate.y + plate.height && plate.y < b.y + b.height;
      expect(hit).toBe(false);
    }
    // solo lo que el texto ya ocupaba (en móvil la placa y, desde 2026-12-13, la franja de evidencia); en escritorio poco
    // (2026-12-27: 800 → 900, la bio nueva ocupa más líneas; una pista de scroll sumaría 120svh y lo rebasaría igual)
    expect(await run(page)).toBeLessThanOrEqual(900);
    // el bucle se detuvo: no hay más cuadros (el cielo fijo, al llegar, pinta uno más: se espera antes)
    await expect(page.locator('[data-hero-canvas][data-sky="ready"]')).toHaveCount(1, { timeout: 20_000 });
    const frames = await page.evaluate(() => new Promise<number>((done) => {
      const gl = document.querySelector<HTMLCanvasElement>('[data-hero-canvas]')!.getContext('webgl2')!;
      let n = 0;
      const draw = gl.drawElements.bind(gl);
      gl.drawElements = (...a: Parameters<typeof draw>) => { n++; draw(...a); };
      setTimeout(() => done(n), 800);
    }));
    expect(frames).toBe(0);
    await page.evaluate(() => scrollTo(0, 300));
    await page.waitForTimeout(300);
    expect(await progress(page)).toBe(0);
    expect(errors).toEqual([]);
  });
});
