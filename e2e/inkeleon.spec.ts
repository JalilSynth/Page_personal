import { expect, test, type FrameLocator, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/** La demo de Inkeleon: el editor del repo con su servidor dentro del navegador (src/scripts/inkeleon-local.ts). */
const pane = (page: Page, who: 'ana' | 'ben'): FrameLocator => page.frameLocator(`[data-pane="${who}"] iframe`);
const text = (f: FrameLocator) => f.locator('#editor .ProseMirror');

async function openDemo(page: Page, path = '/es/demos/inkeleon/') {
  await page.goto(path);
  for (const who of ['ana', 'ben'] as const) await expect(text(pane(page, who))).toHaveCount(1, { timeout: 15_000 });
}

test('dos personas chocan, combinan sus cambios y nadie pierde texto', async ({ page }) => {
  test.slow();
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && /Content Security Policy|inkeleon/i.test(m.text())) errors.push(m.text()); });
  await openDemo(page);
  await expect(pane(page, 'ana').locator('#title')).toHaveValue('Welcome to Inkeleon');
  await page.locator('[data-both] button').click();
  const ben = pane(page, 'ben');
  await expect(ben.locator('#conflict-text')).toContainText('Ana Torres saved a newer version', { timeout: 15_000 });
  await expect(page.locator('[data-say]')).toContainText('Combine both');
  await ben.locator('#combine').click();
  await ben.locator('#latest-use').click();
  await expect(ben.locator('#status')).toContainText('Saved');
  for (const line of ['Ana agregó esta frase.', 'Ben agregó esta otra al mismo tiempo.']) await expect(text(ben)).toContainText(line);
  // Ana recibe el texto combinado sin hacer nada (pregunta cada 5 s).
  await expect(text(pane(page, 'ana'))).toContainText('Ben agregó esta otra', { timeout: 12_000 });
  await page.locator('[data-reset] button').click();
  await expect(page.locator('[data-say]')).toContainText('volvió al inicio');
  await expect(text(pane(page, 'ana'))).toContainText('This document belongs to');
  await expect(text(pane(page, 'ana'))).not.toContainText('Ana agregó');
  expect(errors).toEqual([]);
});

test('lo escrito sobrevive a recargar y no sale del navegador', async ({ page }) => {
  const sent: string[] = [];
  page.on('request', (r) => { if (r.method() !== 'GET' || new URL(r.url()).pathname.startsWith('/api')) sent.push(`${r.method()} ${r.url()}`); });
  await page.goto('/demos/inkeleon/app/');
  await page.getByRole('button', { name: 'Ana Torres' }).click();
  await expect(page.locator('#import-button')).toBeVisible(); // ya entró: antes de eso el campo existe, pero oculto y sin persona
  await page.locator('#import-input').setInputFiles({ name: 'Notas.md', mimeType: 'text/markdown', buffer: Buffer.from('# Uno\n\n- **a**\n- [x](javascript:alert(1))\n\n<img src=x onerror=alert(1)>') });
  await expect(page.locator('#title')).toHaveValue('Notas');
  await expect(page.locator('#editor strong')).toHaveText('a');
  await expect(page.locator('#editor img, #editor a')).toHaveCount(0);
  await page.locator('#editor .ProseMirror').press('Control+End');
  await page.keyboard.type(' guardado');
  await expect(page.locator('#status')).toContainText('✓ Saved');
  await page.reload();
  await expect(page.locator('#editor')).toContainText('guardado');
  // Una segunda persona no ve un documento que no le compartieron.
  await page.getByRole('button', { name: 'Chloe' }).click();
  await expect(page.locator('#notice')).toContainText('do not have access');
  expect(sent).toEqual([]);
});

test('ecuaciones, imágenes y archivos de Word funcionan', async ({ page }) => {
  await page.goto('/demos/inkeleon/app/?as=ana#/document/1');
  await expect(page.locator('#editor .katex').first()).toBeAttached();
  await page.locator('#import-input').setInputFiles('e2e/fixtures/inkeleon.docx');
  await expect(page.locator('#title')).toHaveValue('inkeleon');
  await expect(page.locator('#editor h1')).toHaveText('Informe');
  await expect(page.locator('#editor u')).toHaveText('subrayado');
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
  await page.evaluate((data) => {
    const transfer = new DataTransfer();
    transfer.items.add(new File([Uint8Array.from(data)], 'p.png', { type: 'image/png' }));
    document.querySelector('#editor [contenteditable]')!.dispatchEvent(new ClipboardEvent('paste', { clipboardData: transfer, bubbles: true, cancelable: true }));
  }, [...png]);
  await expect(page.locator('#editor img')).toHaveJSProperty('naturalWidth', 1);
  await expect(page.locator('#status')).toContainText('✓ Saved');
});

test('la página de la demo es accesible y no se desborda', async ({ page }) => {
  await openDemo(page);
  const { violations } = await new AxeBuilder({ page }).exclude('iframe').analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes[0]!.target}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  if ((page.viewportSize()?.width ?? 0) < 900) {
    await expect(page.locator('[data-pane="ben"]')).toBeHidden();
    await page.locator('[data-show="ben"]').click();
    await expect(page.locator('[data-pane="ben"]')).toBeVisible();
    await expect(page.locator('[data-pane="ana"]')).toBeHidden();
  }
});

for (const [path, cta] of [['/projects/', 'Try Inkeleon'], ['/es/projects/', 'Probar Inkeleon'], ['/de/projects/', 'Inkeleon testen']] as const) {
  test(`Proyectos lleva a la demo en su idioma: ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.getByRole('link', { name: cta }).click();
    await expect(page).toHaveURL(new RegExp(`${path.replace('projects/', '')}demos/inkeleon/?$`));
    await expect(page.locator('h1')).toHaveText('Inkeleon');
  });
}

test('el video no pide nada a YouTube hasta que se pulsa', async ({ page }) => {
  const asked: string[] = [];
  const blocked: string[] = [];
  page.on('console', (m) => { if (/Content Security Policy/i.test(m.text())) blocked.push(m.text()); });
  await page.route(/youtube|ytimg/, (r) => { asked.push(r.request().url()); return r.fulfill({ contentType: 'text/html', body: '<title>video</title>' }); });
  await page.goto('/es/demos/inkeleon/');
  const play = page.getByRole('link', { name: 'Ver el video' });
  await play.scrollIntoViewIfNeeded();
  await expect(play).toHaveAttribute('href', 'https://www.youtube.com/watch?v=SZoczVH_cPo');
  expect(asked).toEqual([]);
  await play.click();
  await expect(page.getByTitle('Video de Inkeleon en YouTube')).toBeVisible();
  await expect.poll(() => asked.length).toBeGreaterThan(0);
  expect(asked[0]).toContain('https://www.youtube-nocookie.com/embed/SZoczVH_cPo');
  expect(blocked).toEqual([]);
});
