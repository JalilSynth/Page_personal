import { expect, test, type Page } from '@playwright/test';

/** Helyx en la esquina: reacciona, no estorba y se puede esconder (docs/features/2026-12-29-helyx.md). */
const gata = (page: Page) => page.locator('[data-helyx]');
async function abre(page: Page, path: string) {
  await page.route('https://challenges.cloudflare.com/**', (r) => r.abort());
  await page.goto(path);
  await expect(gata(page)).toHaveClass(/lista/, { timeout: 15_000 });
}
const pose = (page: Page) => gata(page).getAttribute('data-pose');

/** Texto y controles que quedan debajo de lo que se ve de ella (las orejas también cuentan). */
const tapados = (page: Page) => page.evaluate(() => {
  const host = document.querySelector<HTMLElement>('[data-helyx]')!;
  const vista = host.dataset.vista!;
  if (vista === 'fuera') return { vista, bajo: [] as string[] };
  const h = host.getBoundingClientRect();
  const s = h.width / 192;
  const o = vista === 'orejas';
  const b = { left: h.left + (o ? 58 : 50) * s, right: h.left + (o ? 126 : 170) * s, top: innerHeight - (o ? 94 - 72 : 190 - 74) * s, bottom: innerHeight - (o ? 0 : 20) * s };
  const bajo: string[] = [];
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const p = n.parentElement!;
    if (!n.textContent?.trim() || p.closest('script,style,noscript,[data-helyx],.sr-only') || !p.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const r = document.createRange();
    r.selectNodeContents(n);
    for (const c of r.getClientRects()) if (c.width > 1 && c.right > b.left && c.left < b.right && c.bottom > b.top && c.top < b.bottom) bajo.push(n.textContent.trim().slice(0, 40));
  }
  return { vista, bajo };
});

test('sigue el cursor con la cabeza', async ({ page, isMobile }) => {
  test.skip(isMobile, 'en celular no hay cursor');
  await abre(page, '/about');
  await page.waitForTimeout(6500); // que termine de saludar
  await page.mouse.move(60, 700);
  await expect.poll(() => pose(page)).toMatch(/^mirada:(7|14|21)$/);
  const c = (await gata(page).boundingBox())!;
  await page.mouse.move(c.x + 89, 90, { steps: 4 });
  await expect.poll(() => pose(page)).toMatch(/^mirada:(2|3|4)$/);
});

test('un clic en ella la hace rodar', async ({ page }) => {
  await abre(page, '/about');
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(gata(page)).toHaveAttribute('data-vista', 'entera');
  await page.waitForTimeout(6500);
  // Apunta cada acción que hace, para no depender del instante en que se mira.
  await gata(page).evaluate((h) => {
    const w = window as unknown as { hizo: string[] };
    w.hizo = [];
    new MutationObserver(() => { const n = h.dataset.pose!.split(/[:-]/)[0]!; if (w.hizo.at(-1) !== n) w.hizo.push(n); }).observe(h, { attributes: true, attributeFilter: ['data-pose'] });
  });
  const hizo = () => page.evaluate(() => (window as unknown as { hizo: string[] }).hizo);
  await gata(page).locator('[data-cuerpo]').click();
  await expect.poll(async () => (await hizo()).includes('rodar'), { timeout: 10_000 }).toBe(true);
  await expect.poll(async () => (await hizo()).at(-1), { timeout: 15_000 }).toBe('mirada');
});

test('si el cursor se le acerca lo intenta atrapar con la pata de ese lado; de lejos solo lo mira', async ({ page, isMobile }) => {
  test.skip(isMobile, 'en celular no hay cursor');
  await abre(page, '/about');
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(gata(page)).toHaveAttribute('data-vista', 'entera');
  await page.waitForTimeout(6500);
  const c = (await gata(page).boundingBox())!;
  const s = c.width / 192;
  const abajo = page.viewportSize()!.height;
  const en = (x: number, y: number) => [c.x + x * s, abajo - (190 - y) * s] as const; // de la rejilla a la ventana
  for (const [x, y, n] of [[44, 128, 'atrapa-izq-media'], [150, 100, 'atrapa-der-alta'], [46, 164, 'atrapa-izq-baja']] as const) {
    await page.mouse.move(...en(x, y), { steps: 3 });
    await expect.poll(() => pose(page), { timeout: 9000, intervals: [60] }).toContain(n);
    await page.mouse.move(80, 120);
    await expect.poll(() => pose(page), { timeout: 6000 }).toMatch(/^mirada:/);
  }
  await page.waitForTimeout(5000);
  expect(await pose(page)).toMatch(/^mirada:/);
});

for (const path of ['/', '/about', '/es/projects', '/de/quantum-ai', '/ar/activities', '/hi/services', '/contact', '/es/now']) {
  test(`no tapa texto ni botones en ${path}`, async ({ page }) => {
    test.setTimeout(60_000);
    await abre(page, path);
    const alto = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    for (const p of [0.13, 0.31, 0.52, 0.77, 1]) {
      await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), p === 1 ? 1e7 : alto * p);
      await page.waitForTimeout(400);
      await expect(gata(page), 'deja de asomarse cuando la página se detiene').not.toHaveAttribute('data-vista', 'asomada');
      const r = await tapados(page);
      expect(r.bajo, `${path} al ${p * 100} % (${r.vista})`).toEqual([]);
    }
    // Al final de la página hay lugar para ella.
    await expect(gata(page)).toHaveAttribute('data-vista', 'entera');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });
}

test('se esconde, se queda escondida al cambiar de página y se puede regresar', async ({ page }) => {
  await abre(page, '/es/about');
  await page.getByRole('button', { name: 'Esconder a Helyx' }).click();
  await expect(gata(page)).toBeHidden();
  await page.goto('/es/projects');
  await expect(page.getByRole('button', { name: 'Mostrar a Helyx' })).toBeVisible({ timeout: 15_000 });
  await expect(gata(page)).toBeHidden();
  await page.getByRole('button', { name: 'Mostrar a Helyx' }).click();
  await expect(gata(page)).toBeVisible();
});

test('con movimiento reducido se queda sentada y quieta', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abre(page, '/about');
  const antes = await pose(page);
  await page.mouse.move(40, 40);
  await page.mouse.move(300, 300);
  await page.waitForTimeout(1200);
  expect(await pose(page)).toBe(antes);
});

test('el teclado no pasa por ella y nunca tapa lo que tiene el foco', async ({ page, isMobile }) => {
  test.skip(isMobile, 'teclado');
  await page.setViewportSize({ width: 1100, height: 700 });
  await abre(page, '/projects');
  await expect(gata(page)).toHaveAttribute('aria-hidden', 'true');
  for (let i = 0; i < 45; i++) {
    await page.keyboard.press('Tab');
    await page.waitForTimeout(60);
    const mal = await page.evaluate(() => {
      const h = document.querySelector<HTMLElement>('[data-helyx]')!;
      const f = document.activeElement!;
      if (h.contains(f)) return 'el foco entró en ella';
      const filas = ({ entera: 190, asomada: 126, orejas: 94, fuera: 60 } as Record<string, number>)[h.dataset.vista!]!;
      const b = h.getBoundingClientRect();
      const s = b.width / 192;
      const top = innerHeight - Math.max(0, filas - 70) * s;
      const r = f.getBoundingClientRect();
      return top < innerHeight && r.right > b.left + 50 * s && r.left < b.left + 170 * s && r.bottom > top && r.top < innerHeight && h.dataset.vista !== 'orejas' ? `${h.dataset.vista}: ${f.textContent?.trim().slice(0, 30)}` : '';
    });
    expect(mal).toBe('');
  }
});
