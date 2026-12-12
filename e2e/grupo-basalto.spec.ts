import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const GB = '/es/muestras/grupo-basalto';
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

/** El chunk de movimiento se pide tras `load` + un momento ocioso; el script marca el <body> al terminar. */
const motionReady = (page: Page) => expect(page.locator('body')).toHaveAttribute('data-motion', 'ready');
const names = (page: Page) => page.locator('[data-list] > [data-project]:not([hidden]) h2').allTextContents();

/** Rutas pedidas por la página (para saber si se bajó el chunk 3D). */
const watch = (page: Page) => {
  const paths: string[] = [];
  page.context().on('request', (r) => paths.push(new URL(r.url()).pathname));
  return paths;
};
const is3dChunk = (p: string) => /grupo-basalto-obra|WebGLRenderer/.test(p); // escena y núcleo de three.js

/** Pone el scroll para que la sección de la obra tenga el avance `p` (0..1), igual que scrollProgress(). */
const scrollBuildTo = (page: Page, p: number) =>
  page.evaluate((p) => {
    const s = document.querySelector<HTMLElement>('[data-build]')!;
    const top = s.getBoundingClientRect().top + scrollY;
    scrollTo(0, top - (innerHeight * 0.9 - p * s.offsetHeight));
  }, p);

test.describe('Grupo Basalto: movimiento', () => {
  test('obra 3D: el canvas entra sobre el póster y el scroll arma el edificio por etapas', async ({ page }) => {
    test.setTimeout(90_000);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const paths = watch(page);
    // render por defecto (el HTML, antes de que entre el movimiento): póster del edificio terminado
    const html = await (await page.request.get(GB)).text();
    expect(html).toMatch(/data-build-progress="1"/);
    await page.goto(GB);
    const sec = page.locator('[data-build]');
    await expect(page.locator('.build__fig svg')).toHaveAttribute('aria-hidden', 'true');
    await motionReady(page);
    await expect(sec).toHaveAttribute('data-render', '3d', { timeout: 60_000 });
    await page.locator('.build__fig').scrollIntoViewIfNeeded();
    await expect(page.locator('.build__fig.is-3d')).toHaveCount(1, { timeout: 30_000 });
    await expect(page.locator('.build__fig canvas')).toHaveAttribute('aria-hidden', 'true');
    expect(paths.some(is3dChunk)).toBe(true);
    const progress = async () => Number(await sec.getAttribute('data-build-progress'));
    // el runner de CI dibuja WebGL por software: se vuelve a desplazar en cada intento del poll
    // para que un evento de scroll perdido bajo carga no deje el avance atrás
    const at = (f: number) => async () => { await page.evaluate(() => scrollBy(0, -2)); await scrollBuildTo(page, f); return progress(); };
    await expect.poll(at(0.02), { timeout: 20_000 }).toBeLessThan(0.1);
    await expect(sec).toHaveAttribute('data-stage', 'terreno');
    await expect.poll(at(0.5), { timeout: 20_000 }).toBeGreaterThan(0.35);
    expect(await progress()).toBeLessThan(0.65);
    await expect(sec).toHaveAttribute('data-stage', 'estructura');
    await expect.poll(at(1), { timeout: 20_000 }).toBeGreaterThan(0.98);
    await expect(sec).toHaveAttribute('data-stage', 'acabados');
    await expect(page.locator('.build__steps li[data-s="acabados"]')).toHaveText('Fachada y vidrio');
    expect(errors).toEqual([]);
  });

  test('obra 3D: celular de gama media (4 GB, 4 núcleos) sí monta la escena', async ({ page }) => {
    test.setTimeout(90_000);
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 4 });
      Object.defineProperty(navigator, 'deviceMemory', { get: () => 4 });
    });
    await page.goto(GB);
    await expect(page.locator('[data-build]')).toHaveAttribute('data-render', '3d', { timeout: 60_000 });
    await page.locator('.build__fig').scrollIntoViewIfNeeded();
    await expect(page.locator('.build__fig.is-3d')).toHaveCount(1, { timeout: 30_000 });
  });

  test('obra 3D: gama muy baja (2 GB) se queda con el póster y no pide el chunk 3D', async ({ page }) => {
    const paths = watch(page);
    await page.addInitScript(() => Object.defineProperty(navigator, 'deviceMemory', { get: () => 2 }));
    await page.goto(GB);
    await motionReady(page);
    const sec = page.locator('[data-build]');
    await expect(sec).toHaveAttribute('data-render', 'static');
    await expect(page.locator('.build__fig canvas')).toHaveCount(0);
    await scrollBuildTo(page, 0.3);
    await expect(sec).toHaveAttribute('data-build-progress', '1');
    await expect(page.locator('.build__fig svg')).toBeVisible();
    expect(paths.some(is3dChunk)).toBe(false);
  });

  test('portafolio: el filtro dispara FLIP y el orden final es el correcto', async ({ page }) => {
    await page.goto(`${GB}/proyectos`);
    await motionReady(page);
    const list = page.locator('[data-list]');
    await page.getByLabel('Tipo').selectOption('industrial');
    await expect(list).toHaveAttribute('data-flip', /^[1-9]/); // al menos una tarjeta se desplazó con FLIP
    expect(await names(page)).toEqual(['Centro Logístico Pedregal', 'Planta Ferrum', 'Bodegas Arroyo Seco']);
    await page.getByLabel('Ordenar').selectOption('superficie');
    expect(await names(page)).toEqual(['Centro Logístico Pedregal', 'Planta Ferrum', 'Bodegas Arroyo Seco']);
    await page.getByLabel('Tipo').selectOption('');
    const bySize = await names(page);
    expect(bySize.slice(0, 3)).toEqual(['Centro Logístico Pedregal', 'Torre Sauce', 'Planta Ferrum']);
    await expect(list).toHaveAttribute('data-flip', /^[1-9]/);
    await page.getByLabel('Ordenar').selectOption('recientes');
    await expect.poll(async () => (await names(page))[0]).toBe('Lofts Estación');
    await page.getByRole('button', { name: 'Limpiar filtros' }).click();
    await expect(page.locator('[data-project]:not([hidden])')).toHaveCount(10);
    // limpiar regresa también al orden por defecto (el reordenamiento corre tras el evento reset)
    await expect.poll(async () => (await names(page))[0]).toBe('Torre Sauce');
  });

  test('contadores: terminan en el valor final, aria-live apagado y valor real para lectores', async ({ page }) => {
    await page.goto(GB);
    const nums = page.locator('.stats .num');
    await expect(nums).toHaveText(['120,000', '18', '64']); // el valor final ya viene en el HTML
    await expect(page.locator('.stats [aria-live]')).toHaveCount(0);
    await expect(nums.first()).toHaveAttribute('aria-hidden', 'true');
    await expect(page.locator('.stats .sr-only')).toHaveText(['120,000', '18', '64']);
    await motionReady(page);
    await page.locator('.stats').scrollIntoViewIfNeeded();
    await expect(nums).toHaveText(['120,000', '18', '64'], { timeout: 8000 });
    await expect(page.locator('.stats .sr-only')).toHaveText(['120,000', '18', '64']);
  });

  test('sin kickers sobre los títulos y «Ejemplo» dentro del encabezado', async ({ page }) => {
    for (const path of [GB, `${GB}/proyectos`, `${GB}/cotizacion`, `${GB}/proyectos/torre-sauce`]) {
      await page.goto(path);
      await expect(page.locator('p.eyebrow')).toHaveCount(0);
    }
    await page.goto(GB);
    await expect(page.getByRole('heading', { name: /Lo que dirían nuestros clientes/ }).locator('.ejemplo')).toHaveText('Ejemplo');
  });

  test('axe AA con el movimiento y la escena 3D cargados', async ({ page }) => {
    await page.goto(GB);
    await motionReady(page);
    await expect(page.locator('[data-build]')).toHaveAttribute('data-render', '3d', { timeout: 60_000 });
    const r = await new AxeBuilder({ page }).withTags(tags).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });
});

test.describe('Grupo Basalto: prefers-reduced-motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('inicio: todo en su estado final, sin chunk de movimiento ni chunk 3D', async ({ page }) => {
    const paths = watch(page);
    await page.goto(GB);
    await expect(page.locator('body')).toHaveAttribute('data-motion', 'off');
    const sec = page.locator('[data-build]');
    await scrollBuildTo(page, 0.1);
    await expect(sec).toHaveAttribute('data-build-progress', '1');
    await expect(sec).not.toHaveAttribute('data-stage', /.+/);
    await expect(page.locator('.build__fig svg')).toBeVisible();
    await expect(page.locator('.build__fig canvas')).toHaveCount(0);
    await page.waitForTimeout(1500);
    expect(paths.some(is3dChunk)).toBe(false);
    await page.locator('.stats').scrollIntoViewIfNeeded();
    await expect(page.locator('.stats .num')).toHaveText(['120,000', '18', '64']);
  });

  test('portafolio: filtra y ordena igual, sin FLIP', async ({ page }) => {
    await page.goto(`${GB}/proyectos`);
    await page.getByLabel('Tipo').selectOption('industrial');
    await page.getByLabel('Ordenar').selectOption('superficie');
    expect(await names(page)).toEqual(['Centro Logístico Pedregal', 'Planta Ferrum', 'Bodegas Arroyo Seco']);
    await expect(page.locator('[data-list]')).not.toHaveAttribute('data-flip', /.*/);
  });
});

test.describe('Grupo Basalto: sin JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('inicio: póster del edificio terminado y cifras finales en el HTML', async ({ page }) => {
    await page.goto(GB);
    await expect(page.locator('[data-build]')).toHaveAttribute('data-build-progress', '1');
    await expect(page.locator('[data-build]')).not.toHaveAttribute('data-render', /.+/);
    await expect(page.locator('.build__fig svg')).toHaveAttribute('aria-hidden', 'true');
    await expect(page.locator('.build__fig svg')).toBeVisible();
    await expect(page.locator('.build__fig canvas')).toHaveCount(0);
    await expect(page.locator('.stats .num')).toHaveText(['120,000', '18', '64']);
    await expect(page.getByRole('heading', { name: 'El edificio se levanta mientras bajas' })).toBeVisible();
  });

  test('portafolio: se ven los 10 proyectos y los filtros siguen ocultos', async ({ page }) => {
    await page.goto(`${GB}/proyectos`);
    await expect(page.locator('[data-project]')).toHaveCount(10);
    await expect(page.locator('[data-project]:not([hidden])')).toHaveCount(10);
    await expect(page.locator('form[data-filters]')).toBeHidden();
  });

  test('cotización: el aviso <noscript> existe en el DOM', async ({ page }) => {
    await page.goto(`${GB}/cotizacion`);
    // Con JS apagado Playwright no pinta el contenido de <noscript>: solo se comprueba que está en el DOM.
    await expect(page.locator('noscript')).toHaveCount(1);
  });
});
