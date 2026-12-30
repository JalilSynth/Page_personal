// Graba a Helyx tranquila, feliz, atrapando, durmiéndose y despertando. Solo mira, no envía nada.
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
const [base] = process.argv.slice(2);
const b = await chromium.launch(); const W = 1000, H = 640;
async function escena(nombre, op, f) {
  const c = await b.newContext({ viewport: { width: W, height: H }, ...op, recordVideo: { dir: 'videos', size: op.viewport ?? { width: W, height: H } } });
  const g = await c.newPage(); const mal = [];
  g.on('console', (m) => { if (m.type() === 'error') mal.push(m.text().slice(0, 160)); }); g.on('pageerror', (e) => mal.push(String(e).slice(0, 160)));
  await g.addInitScript(() => addEventListener('DOMContentLoaded', () => {
    const d = document.createElement('div'); d.innerHTML = '<svg width="22" height="30" viewBox="0 0 16 27"><path d="M1 1v21l5-4 3 8 3-1-3-8h6z" fill="#fff" stroke="#111"/></svg>';
    Object.assign(d.style, { position: 'fixed', left: 0, top: 0, zIndex: 99999, pointerEvents: 'none' }); if (matchMedia('(hover: hover)').matches) document.documentElement.append(d);
    addEventListener('pointermove', (e) => { d.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; });
    const h = document.querySelector('[data-helyx]'); window.__p = [];
    new MutationObserver(() => window.__p.push([Math.round(performance.now()), h.dataset.pose])).observe(h, { attributes: true, attributeFilter: ['data-pose'] });
  }));
  const t0 = Date.now(); const di = (x) => console.log(`${nombre} ${((Date.now() - t0) / 1000).toFixed(1)} s | ${x}`);
  const hizo = async () => { const p = await g.evaluate(() => window.__p.splice(0)); const r = []; for (const [t, x] of p) { const n = x.split(':')[0]; if (r.at(-1)?.[0] !== n) r.push([n, t, t, 0]); r.at(-1)[2] = t; r.at(-1)[3]++; } return r.map(([n, a, z, k]) => `${n} ${((z - a) / 1000).toFixed(1)}s/${k}`).join(' > '); };
  const huella = () => g.evaluate(() => { const c = document.querySelector('[data-helyx] canvas'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 0, n = 0; for (let i = 0; i < d.length; i += 4) { if (d[i + 3]) n++; h = (h * 31 + d[i] + d[i + 3]) | 0; } return `${n}:${h}`; });
  try { await f(g, di, hizo, huella); } catch (e) { di('FALLO ' + String(e).slice(0, 300)); }
  di('errores ' + JSON.stringify(mal)); const v = g.video(); await c.close(); return [nombre, readFileSync(await v.path()).toString('base64')];
}
const ve = async (g) => { await g.goto(base + '/es/about'); await g.locator('[data-helyx].lista').waitFor({ timeout: 20000 }); await g.evaluate(() => window.scrollTo(0, 1e6)); };
const lejos = (g) => g.mouse.move(W * 0.4, H * 0.8, { steps: 10 });
const cerca = async (g, x, y) => { const r = await g.locator('[data-helyx]').boundingBox(); const s = r.width / 192; await g.mouse.move(r.x + x * s, H - (190 - y) * s, { steps: 12 }); };
const R = await Promise.all([
  escena('A', {}, async (g, di, hizo) => {
    await ve(g); await g.waitForTimeout(9000); di(await hizo());
    await lejos(g); await g.waitForTimeout(14000); di('tranquila: ' + await hizo());
    await g.locator('main a[download],main a[href$=".pdf"]').first().hover(); await g.waitForTimeout(6500); di('CV: ' + await hizo());
    await lejos(g); await g.waitForTimeout(1000); await cerca(g, 42, 128); await g.waitForTimeout(3000); di('cerca: ' + await hizo());
    await lejos(g); await g.waitForTimeout(3000); await cerca(g, 146, 166); await g.waitForTimeout(3000); di('cerca: ' + await hizo());
    await lejos(g); await g.waitForTimeout(62000); di('sin tocar 62 s: ' + await hizo());
    await g.mouse.move(W * 0.3, H * 0.6, { steps: 6 }); await g.waitForTimeout(5000); di('despierta: ' + await hizo());
  }),
  escena('B', {}, async (g, di, hizo) => {
    await ve(g); await g.waitForTimeout(8000); await lejos(g); await g.waitForTimeout(41500); di('a medio dormirse: ' + await hizo());
    await g.mouse.move(W * 0.3, H * 0.6, { steps: 6 }); await g.waitForTimeout(4000); di('despierta: ' + await hizo());
    await cerca(g, 60, 120); await g.mouse.down(); await g.mouse.up(); await g.waitForTimeout(8000); di('clic: ' + await hizo());
    await g.goto(base + '/es/projects'); await g.waitForTimeout(6000); di('otra pagina: ' + await hizo());
  }),
  escena('C', { viewport: { width: 1600, height: 900 } }, async (g, di, hizo) => {
    await g.goto(base + '/es/about'); await g.waitForTimeout(1500);
    for (const p of ['/es/contact', '/es/services', '/es/now', '/es/credits', '/es']) { await g.goto(base + p); await g.waitForTimeout(5500); di(p + ' ' + await g.locator('[data-helyx]').getAttribute('data-vista') + ': ' + await hizo()); }
  }),
  escena('quieta', { reducedMotion: 'reduce' }, async (g, di, hizo, huella) => { await ve(g); await g.waitForTimeout(3000); const a = await huella(); await g.waitForTimeout(8000); const z = await huella(); di(`misma imagen ${a === z} ${a}`); }),
  escena('cel', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, async (g, di, hizo, huella) => {
    await ve(g); await g.waitForTimeout(9000); di(await hizo() + ' ' + await huella()); await g.touchscreen.tap(100, 300); await g.waitForTimeout(2000);
    const r = await g.locator('[data-helyx]').boundingBox(); di('vista ' + await g.locator('[data-helyx]').getAttribute('data-vista')); await g.touchscreen.tap(r.x + r.width / 2, r.y + r.height * 0.6); await g.waitForTimeout(8000); di('toque: ' + await hizo()); }),
]);
await b.close();
for (const [n, d] of R) for (let i = 0; i < d.length; i += 4000) console.log(`B64${n}:` + d.slice(i, i + 4000));
