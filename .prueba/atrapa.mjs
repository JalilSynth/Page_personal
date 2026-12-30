// Graba la página con un cursor visible junto a Helyx: seis veces, una por pata y altura. Solo mira, no envía nada.
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
const [base, w = '1280', h = '720'] = process.argv.slice(2);
const b = await chromium.launch();
const c = await b.newContext({ viewport: { width: +w, height: +h }, recordVideo: { dir: 'videos', size: { width: +w, height: +h } } });
const g = await c.newPage(); const mal = [];
g.on('console', (m) => { if (m.type() === 'error') mal.push(m.text().slice(0, 160)); });
await g.addInitScript(() => addEventListener('DOMContentLoaded', () => {
  const d = document.createElement('div'); d.id = 'flecha';
  d.innerHTML = '<svg width="22" height="30" viewBox="0 0 16 27"><path d="M1 1v21l5-4 3 8 3-1-3-8h6z" fill="#fff" stroke="#111"/></svg>';
  Object.assign(d.style, { position: 'fixed', left: 0, top: 0, zIndex: 99999, pointerEvents: 'none' }); document.documentElement.append(d);
  addEventListener('pointermove', (e) => { d.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; });
}));
await g.goto(base + '/es/about'); await g.locator('[data-helyx].lista').waitFor({ timeout: 20000 });
await g.evaluate(() => window.scrollTo(0, 1e6)); await g.waitForTimeout(7500);
const q = g.locator('[data-helyx]'); const r = await q.boundingBox(); const s = r.width / 192;
console.log('vista', await q.getAttribute('data-vista'), 'escala', s);
for (const [x, y] of [[42, 128], [150, 122], [46, 84], [142, 98], [48, 164], [146, 166]]) {
  await g.mouse.move(+w * 0.45, +h * 0.35, { steps: 12 }); await g.waitForTimeout(3600);
  await g.mouse.move(r.x + x * s, +h - (190 - y) * s, { steps: 14 });
  const v = new Set(); for (let i = 0; i < 45; i++) { v.add((await q.getAttribute('data-pose'))); await g.waitForTimeout(50); }
  console.log(x, y, [...v].join(' '));
}
console.log('errores', JSON.stringify(mal));
const v = g.video(); await c.close(); const d = readFileSync(await v.path()).toString('base64'); await b.close();
for (let i = 0; i < d.length; i += 4000) console.log('B64:' + d.slice(i, i + 4000));
