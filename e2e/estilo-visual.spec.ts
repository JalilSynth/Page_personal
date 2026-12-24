/**
 * Plan docs/plans/2026-12-13-estilo-visual-portafolio.md: evidencia en la primera pantalla (escritorio),
 * botón de pausa (WCAG 2.2.2), «¿Qué es real aquí?», sin «—» en el HTML y la explicación interactiva de Lever.
 */
import { expect, test } from '@playwright/test';
import { LANGS, ui, type Lang } from '../src/i18n/ui';

const pre = (l: Lang) => (l === 'en' ? '' : `/${l}`);
const wake = (page: import('@playwright/test').Page) => page.keyboard.press('Shift');

test.beforeEach(async ({ page }) => {
  await page.route('**/sky/v1/*.ktx2', (r) => r.abort());
  await page.route('**/models/**/*.glb', () => {});
  await page.route('**/planets/v1/*.ktx2', () => {});
});

for (const lang of LANGS) {
  test(`${lang}: las 4 cifras de evidencia van dentro del hero y llevan a su caso`, async ({ page }, info) => {
    await page.goto(`${pre(lang)}/`);
    const items = page.locator('.hero .ev-mini a');
    await expect(items).toHaveCount(4);
    await expect(items.first()).toHaveAttribute('href', new RegExp(`${lang === 'en' ? '' : `/${lang}`}/quantum-ai#rekey$`));
    if (info.project.name === 'desktop') {
      const vh = page.viewportSize()!.height;
      // la cifra de cada tarjeta (lo que importa) queda sobre el pliegue, también en 1280 × 720
      for (const a of await page.locator('.hero .ev-mini__num').all()) {
        const b = (await a.boundingBox())!;
        expect(b.y + b.height, `${lang}: evidencia bajo el pliegue`).toBeLessThanOrEqual(vh);
      }
    }
  });

  test(`${lang}: «¿Qué es real aquí?» se abre con el teclado`, async ({ page, isMobile }) => {
    // escritorio a 1440×900: en 1280×720 el botón queda bajo el pliegue, el foco desplaza y el texto del hero se desvanece
    if (!isMobile) await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${pre(lang)}/`);
    const sum = page.locator('.hero__tools--info details.real summary');
    await expect(sum).toHaveText(new RegExp(ui[lang]['hero.real.title'].replace(/[?]/g, '\\?')));
    await sum.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.hero__tools--info .real__panel li')).toHaveCount(ui[lang]['hero.real.items'].length);
    // 2026-12-15: botón rojo de cerrar dentro del panel; el foco vuelve al que lo abrió
    const close = page.locator('.hero__tools--info .real__panel [data-pop-close]');
    await expect(close).toHaveText(new RegExp(ui[lang]['hero.real.close']));
    await close.click();
    await expect(page.locator('.hero__tools--info details.real')).not.toHaveAttribute('open', /.*/);
    await expect(sum).toBeFocused();
  });
}

test('sin JS no hay lecturas «—» en el hero', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto('/');
  await expect(page.locator('.hero__hud')).not.toContainText('—');
  await expect(page.locator('[data-hero-pause]')).toBeHidden();
  await ctx.close();
});

test('el botón de pausa detiene la escena y recuerda la elección', async ({ page }) => {
  await page.goto('/?still=1');
  await wake(page);
  const hero = page.locator('[data-hero]');
  await expect(hero).toHaveClass(/is-live/, { timeout: 15_000 });
  const btn = page.locator('[data-hero-pause]');
  await expect(btn).toBeVisible();
  await expect(btn).toHaveText(ui.en['hero.pause']);
  await btn.click();
  await expect(btn).toHaveText(ui.en['hero.play']);
  await expect(hero).toHaveClass(/is-paused/);
  expect(await page.evaluate(() => localStorage.getItem('mrjalil:hero-paused'))).toBe('1');
  await page.reload();
  await wake(page);
  await expect(hero).toHaveClass(/is-live/, { timeout: 15_000 });
  await expect(btn).toHaveText(ui.en['hero.play']);
  await btn.click();
  await expect(btn).toHaveText(ui.en['hero.pause']);
  expect(await page.evaluate(() => localStorage.getItem('mrjalil:hero-paused'))).toBeNull();
});

test.describe('movimiento reducido', () => {
  test.use({ reducedMotion: 'reduce' });
  test('no hay botón de pausa (la escena ya está quieta)', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('[data-hero]')).toHaveClass(/is-live/, { timeout: 15_000 });
    await expect(page.locator('[data-hero-pause]')).toBeHidden();
  });
});

test('Lever: controlar solo por el confusor recupera el efecto', async ({ page }) => {
  await page.goto('/es/projects');
  const lx = page.locator('#lever-explora');
  const est = lx.locator('[data-lx-est]');
  await expect(lx.locator('fieldset')).toBeEnabled();
  const all = Number((await est.textContent())!.replace('−', '-'));
  expect(Math.abs(all - 0.5)).toBeGreaterThan(0.5);
  await lx.locator('input[value=M]').uncheck();
  await lx.locator('input[value=K]').uncheck();
  const only = Number((await est.textContent())!.replace('−', '-'));
  expect(Math.abs(only - 0.5)).toBeLessThan(0.05);
  await expect(lx.locator('[data-lx-verdict]')).toHaveAttribute('data-ok', '1');
});

// Controles de la escena (2026-12-13): velocidad del reloj por pasos y enfoque de cada planeta.
test('controles: la velocidad sube y baja por pasos entre 100 s y 0.5 s por día', async ({ page }) => {
  // la escena corre con SwiftShader en CI: cada clic espera un cuadro (como en sky.spec.ts, 90 s)
  test.setTimeout(90_000);
  await page.goto('/es/?still=1');
  await wake(page);
  const hero = page.locator('[data-hero]');
  await expect(hero).toHaveClass(/is-live/, { timeout: 15_000 });
  const ctl = page.locator('[data-hero-ctl]');
  await expect(ctl).toBeVisible();
  await ctl.locator('summary').click();
  const out = page.locator('[data-speed-out]');
  await expect(out).toContainText('= 10 s');
  const faster = page.locator('[data-speed="1"]'), slower = page.locator('[data-speed="-1"]');
  for (let i = 0; i < 4; i++) await faster.click(); // de 10 s a 0.5 s: 4 pasos
  await expect(faster).toBeDisabled();
  await expect(out).toContainText('= 0.5 s');
  await expect(hero).toHaveAttribute('data-time-speed', '20');
  for (let i = 0; i < 7; i++) await slower.click(); // de 0.5 s a 100 s: 7 pasos
  await expect(slower).toBeDisabled();
  await expect(out).toContainText('= 100 s');
  await page.locator('[data-speed-reset]').click();
  await expect(out).toContainText('= 10 s');
  await expect(hero).toHaveAttribute('data-time-speed', '1');
});

test('controles: enfocar un planeta y volver; el scroll suelta el enfoque', async ({ page }) => {
  await page.goto('/es/?still=1');
  await wake(page);
  const hero = page.locator('[data-hero]');
  await expect(hero).toHaveClass(/is-live/, { timeout: 15_000 });
  await page.locator('[data-hero-ctl] summary').click();
  const sel = page.locator('select[data-focus]');
  await expect(sel.locator('option')).toHaveCount(10); // vista general, el Sol y los 8 planetas
  await sel.selectOption('saturn');
  await expect(hero).toHaveAttribute('data-focused', 'saturn');
  await sel.selectOption('');
  await expect(hero).toHaveAttribute('data-focused', '');
  await sel.selectOption('mars');
  await expect(hero).toHaveAttribute('data-focused', 'mars');
  await page.locator('[data-hero-ctl] summary').click();
  await page.mouse.wheel(0, 900);
  await expect(hero).toHaveAttribute('data-focused', '', { timeout: 5_000 });
  await expect(sel).toHaveValue('');
});

// Órbita alrededor del planeta enfocado (2026-12-14): arrastre y botones (alternativa sin arrastre, WCAG 2.5.7).
test('órbita: con un planeta enfocado, los botones y el arrastre giran la cámara', async ({ page }, info) => {
  test.setTimeout(90_000);
  await page.goto('/es/?still=1');
  await wake(page);
  const hero = page.locator('[data-hero]');
  await expect(hero).toHaveClass(/is-live/, { timeout: 15_000 });
  await page.locator('[data-hero-ctl] summary').click();
  const pad = page.locator('[data-orbit-ctl]');
  await expect(pad).toBeHidden(); // sin enfoque no hay órbita
  await page.locator('select[data-focus]').selectOption('jupiter');
  await expect(pad).toBeVisible();
  await expect(hero).toHaveAttribute('data-orbit', '0.00,0.00');
  await page.locator('[data-orbit="1,0"]').click();
  await expect(hero).toHaveAttribute('data-orbit', '0.35,0.00');
  for (let i = 0; i < 8; i++) await page.locator('[data-orbit="0,1"]').click();
  await expect(hero).toHaveAttribute('data-orbit', '0.35,1.20'); // la elevación se acota
  if (info.project.name === 'desktop') {
    await page.locator('[data-hero-ctl] summary').click(); // cierra el panel
    await page.mouse.move(1150, 150);
    await page.mouse.down();
    for (let i = 1; i <= 10; i++) await page.mouse.move(1150 - i * 10, 150);
    await page.mouse.up();
    await expect(hero).not.toHaveAttribute('data-orbit', '0.35,1.20');
  }
  // volver a la vista general esconde la órbita
  if ((await page.locator('[data-hero-ctl]').getAttribute('open')) === null) await page.locator('[data-hero-ctl] summary').click();
  await page.locator('select[data-focus]').selectOption('');
  await expect(pad).toBeHidden();
});

// 2026-12-15: enfoque al Sol, «Ocultar controles» dentro del panel y el modo «Ver escena».
test('controles: enfocar el Sol y ocultar el menú desde el propio panel', async ({ page }) => {
  await page.goto('/es/?still=1');
  await wake(page);
  const hero = page.locator('[data-hero]');
  await expect(hero).toHaveClass(/is-live/, { timeout: 15_000 });
  const ctl = page.locator('[data-hero-ctl]');
  await ctl.locator('summary').click();
  await page.locator('select[data-focus]').selectOption('sun');
  await expect(hero).toHaveAttribute('data-focused', 'sun');
  await expect(page.locator('[data-orbit-ctl]')).toBeVisible();
  const hide = page.locator('[data-ctl-hide]');
  await expect(hide).toHaveText(new RegExp(ui.es['hero.ctl.hide']));
  await hide.click();
  await expect(ctl).not.toHaveAttribute('open', /.*/);
  await expect(ctl.locator('summary')).toBeFocused();
  await expect(hero).toHaveAttribute('data-focused', 'sun'); // ocultar el menú no suelta el enfoque
});

test('«Ver escena» esconde los cuadros; «Mostrar todo» y el menú siguen a mano', async ({ page }) => {
  // recorre toda la escena (entrar, menú, salir, Escape): en el runner de CI cargado pasa de 30 s
  test.slow();
  await page.goto('/es/?still=1');
  await wake(page);
  const hero = page.locator('[data-hero]');
  await expect(hero).toHaveClass(/is-live/, { timeout: 15_000 });
  const view = page.locator('[data-scene-view]');
  const back = page.locator('[data-scene-back]');
  await expect(back).toBeHidden();
  await view.click();
  await expect(hero).toHaveClass(/is-scene/);
  for (const s of ['.hero__plate', '.ev-mini', '.hero__hud', '[data-hero-pause]']) await expect(page.locator(s)).toBeHidden();
  await expect(back).toBeFocused();
  await expect(page.locator('[data-hero-ctl] summary')).toBeVisible();
  await page.locator('[data-hero-ctl] summary').click();
  await expect(page.locator('select[data-focus]')).toBeVisible(); // solo el menú de la escena
  await expect(page.locator('.hero__plate')).toBeHidden();
  await page.locator('[data-ctl-hide]').click();
  await back.click();
  await expect(hero).not.toHaveClass(/is-scene/);
  await expect(page.locator('.hero__plate')).toBeVisible();
  await expect(view).toBeFocused();
  // Escape también regresa los cuadros
  await view.click();
  await page.keyboard.press('Escape');
  await expect(hero).not.toHaveClass(/is-scene/);
});
