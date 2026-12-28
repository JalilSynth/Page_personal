/** Carruseles de lo más reciente en Actividades y Proyectos (docs/features/2026-12-27-carruseles-recientes.md). */
import { expect, test, type Page } from '@playwright/test';
import { LANGS, ui, type Lang } from '../src/i18n/ui';

const pre = (l: Lang) => (l === 'en' ? '' : `/${l}`);
const box = (page: Page) => page.locator('[data-recent]');
const at = (page: Page) => box(page).locator('[data-count] b');
/** Borde de inicio de la lámina n contra el del carrusel, en px (0 = en su lugar). */
const gap = (page: Page, n: number, rtl = false) =>
  page.evaluate(([i, r]) => {
    const t = document.querySelector('[data-track]')!, a = t.children[i as number]!.getBoundingClientRect(), b = t.getBoundingClientRect();
    return Math.abs(r ? a.right - b.right : a.left - b.left);
  }, [n, rtl] as const);

for (const lang of LANGS) {
  for (const path of ['activities', 'projects'] as const) {
    test(`${lang}/${path}: del más nuevo al más viejo, y cada lámina lleva a una ficha que existe`, async ({ page, request }) => {
      await page.goto(`${pre(lang)}/${path}`);
      await expect(box(page).locator('h2')).toHaveText(ui[lang]['recent.title']);
      const days = await box(page).locator('time').evaluateAll((e) => e.map((x) => x.getAttribute('datetime')!));
      expect(days.length).toBeGreaterThan(1);
      expect(days.length).toBeLessThanOrEqual(6);
      expect(days).toEqual([...days].sort().reverse());
      const quantum = await (await request.get(`${pre(lang)}/quantum-ai`)).text();
      for (const href of await box(page).locator('[data-slide-link]').evaluateAll((e) => e.map((a) => a.getAttribute('href')!))) {
        const [to, id] = href.split('#');
        if (to) expect(quantum).toContain(`id="${id}"`);
        else await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    });
  }
}

test('flechas, puntos y teclado mueven el carrusel y lo dejan en pausa', async ({ page }) => {
  await page.goto('/es/projects');
  await expect(box(page)).toHaveAttribute('data-ready', '');
  await box(page).getByRole('button', { name: ui.es['recent.next'] }).click();
  await expect(at(page)).toHaveText('2');
  await expect(box(page)).toHaveAttribute('data-paused', '');
  await expect.poll(() => gap(page, 1)).toBeLessThan(2);
  await box(page).locator('[data-dot]').nth(3).click();
  await expect(at(page)).toHaveText('4');
  await expect(box(page).locator('[data-dot]').nth(3)).toHaveAttribute('aria-current', 'true');
  await expect.poll(() => gap(page, 3)).toBeLessThan(2);
  await page.keyboard.press('ArrowLeft');
  await expect(at(page)).toHaveText('3');
  await expect(box(page).locator('[data-dot]').nth(2)).toBeFocused();
  await expect.poll(() => gap(page, 2)).toBeLessThan(2);
  // desde la primera, «anterior» va a la última
  await box(page).locator('[data-dot]').first().click();
  await expect.poll(() => gap(page, 0)).toBeLessThan(2);
  await box(page).getByRole('button', { name: ui.es['recent.prev'] }).click();
  await expect(at(page)).toHaveText(String(await box(page).locator('[data-dot]').count()));
});

test('avanza solo, se puede pausar y recuerda la pausa', async ({ page }) => {
  await page.goto('/es/activities');
  await box(page).locator('[data-track]').scrollIntoViewIfNeeded();
  await expect(box(page)).toHaveAttribute('data-live', '');
  await expect(at(page)).toHaveText('2', { timeout: 12_000 });
  await expect(box(page)).not.toHaveAttribute('data-paused', '');
  await box(page).getByRole('button', { name: ui.es['recent.pause'] }).click();
  await expect(box(page).getByRole('button', { name: ui.es['recent.play'] })).toBeVisible();
  await page.reload();
  await expect(box(page).getByRole('button', { name: ui.es['recent.play'] })).toBeVisible();
  await page.mouse.move(0, 0);
  await page.waitForTimeout(8_000);
  await expect(at(page)).toHaveText('1');
});

test('el cursor encima detiene el avance', async ({ page, isMobile }) => {
  test.skip(isMobile, 'sin cursor en táctil');
  await page.goto('/es/activities');
  await box(page).locator('.slide').first().hover();
  await expect(box(page)).toHaveAttribute('data-live', '');
  const state = () => box(page).locator('[aria-current="true"] [data-fill]').evaluate((e) => getComputedStyle(e).animationPlayState);
  expect(await state()).toBe('paused');
  await page.mouse.move(2, 2);
  await expect.poll(state).toBe('running');
});

test('se arrastra con el ratón sin abrir la lámina, y un clic sí la abre', async ({ page, isMobile }) => {
  test.skip(isMobile, 'en táctil es el scroll nativo');
  await page.goto('/es/activities');
  await box(page).locator('[data-track]').scrollIntoViewIfNeeded();
  const r = (await box(page).locator('[data-track]').boundingBox())!;
  await page.mouse.move(r.x + r.width * 0.7, r.y + r.height / 2);
  await page.mouse.down();
  await page.mouse.move(r.x + r.width * 0.3, r.y + r.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect(at(page)).toHaveText('2');
  await expect.poll(() => gap(page, 1)).toBeLessThan(2);
  expect(new URL(page.url()).hash).toBe('');
  const id = (await box(page).locator('[data-slide-link]').nth(1).getAttribute('href'))!.slice(1);
  await box(page).locator('.slide').nth(1).click();
  await expect(page).toHaveURL(new RegExp(`#${id}$`));
  await expect(page.locator(`[id="${id}"]`)).toBeInViewport();
});

test('de derecha a izquierda: empieza a la derecha y las flechas van al revés', async ({ page }) => {
  await page.route('**/es/projects', async (r) => {
    const res = await r.fetch();
    await r.fulfill({ response: res, body: (await res.text()).replace('<html ', '<html dir="rtl" ') });
  });
  await page.goto('/es/projects');
  await expect(box(page)).toHaveAttribute('data-ready', '');
  await expect.poll(() => gap(page, 0, true)).toBeLessThan(2);
  await box(page).getByRole('button', { name: ui.es['recent.next'] }).click();
  await expect(at(page)).toHaveText('2');
  await expect.poll(() => gap(page, 1, true)).toBeLessThan(2);
  await page.keyboard.press('ArrowLeft'); // a la izquierda está la siguiente
  await expect(at(page)).toHaveText('3');
  await expect.poll(() => gap(page, 2, true)).toBeLessThan(2);
});

test('una lámina abre la tarjeta aunque el filtro la tenga oculta', async ({ page }) => {
  await page.goto('/es/projects');
  await expect(box(page)).toHaveAttribute('data-ready', '');
  const link = box(page).locator('[data-slide-link][href^="#"]').first();
  const id = (await link.getAttribute('href'))!;
  const kind = await page.locator(`li:has(> ${id})`).getAttribute('data-kind');
  await page.locator(`[data-filter] button:not([data-k="all"]):not([data-k="${kind}"])`).first().click();
  await expect(page.locator(id)).toBeHidden();
  await link.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator(id)).toBeInViewport();
});

test.describe('movimiento reducido', () => {
  test.use({ reducedMotion: 'reduce' });
  test('no avanza solo ni muestra el botón de pausa; las flechas sí funcionan', async ({ page }) => {
    await page.goto('/es/activities');
    await box(page).locator('[data-track]').scrollIntoViewIfNeeded();
    await expect(box(page).locator('[data-toggle]')).toBeHidden();
    expect(await box(page).locator('[aria-current="true"] [data-fill]').evaluate((e) => getComputedStyle(e).animationName)).toBe('none');
    await box(page).getByRole('button', { name: ui.es['recent.next'] }).click();
    await expect.poll(() => gap(page, 1)).toBeLessThan(2);
  });
});

test.describe('sin JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('se ven las láminas y no los controles', async ({ page }) => {
    await page.goto('/es/projects');
    await expect(box(page).locator('.slide').first()).toBeVisible();
    await expect(box(page).locator('[data-next]')).toBeHidden();
  });
});
