import { chromium, devices } from '@playwright/test';
import { mkdirSync } from 'node:fs';
mkdirSync('capturas', { recursive: true });
const URL0 = 'http://localhost:4321';
const b = await chromium.launch();
const modes = { compu: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.5 }, celular: { ...devices['Pixel 7'] } };
await Promise.all(Object.entries(modes).flatMap(([m, o]) => ['activities', 'projects'].map(async (p) => {
  const c = await b.newContext(o);
  const g = await c.newPage();
  await g.goto(`${URL0}/es/${p}`, { waitUntil: 'networkidle' });
  await g.screenshot({ type: 'jpeg', quality: 82, path: `capturas/${p}-${m}-pagina.jpg` });
  const r = g.locator('[data-recent]');
  await r.locator('[data-toggle]').click();
  const n = await r.locator('.slide').count();
  for (let i = 0; i < n; i++) { await r.locator('[data-dot]').nth(i).click(); await g.waitForTimeout(1300); await r.screenshot({ type: 'jpeg', quality: 82, path: `capturas/${p}-${m}-${i + 1}.jpg` }); }
  await c.close();
})));
// de derecha a izquierda, alemán y 320 px
for (const [name, path, rtl, w] of [['rtl', '/es/projects', true, 1280], ['rtl-celular', '/es/activities', true, 390], ['de-320', '/de/projects', false, 320], ['768', '/es/activities', false, 768]]) {
  const g = await b.newPage({ viewport: { width: w, height: 800 } });
  if (rtl) await g.route(`**${path}`, async (r) => { const x = await r.fetch(); await r.fulfill({ response: x, body: (await x.text()).replace('<html ', '<html dir="rtl" ') }); });
  await g.goto(URL0 + path, { waitUntil: 'networkidle' });
  await g.locator('[data-next]').click(); await g.waitForTimeout(1300);
  await g.locator('[data-recent]').screenshot({ type: 'jpeg', quality: 82, path: `capturas/${name}.jpg` });
  await g.close();
}
// clips
await Promise.all([['compu', { viewport: { width: 1280, height: 720 } }], ['celular', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }]].flatMap(([m, o]) => ['activities', 'projects'].map(async (p) => {
  const c = await b.newContext({ ...o, recordVideo: { dir: `capturas/clip-${p}-${m}`, size: o.viewport } });
  const g = await c.newPage();
  await g.goto(`${URL0}/es/${p}`);
  await g.locator('[data-recent]').evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 130));
  await g.waitForTimeout(16_000);
  await g.locator('[data-next]').click(); await g.waitForTimeout(1500);
  await g.locator('[data-next]').click(); await g.waitForTimeout(1500);
  await c.close();
})));
await b.close();
