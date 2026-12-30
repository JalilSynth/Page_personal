import { chromium, devices } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
const U = 'http://localhost:4321';
const b = await chromium.launch();
mkdirSync('capturas', { recursive: true });
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
/** Cursor visible para el video. */
const CURSOR = () => {
  addEventListener('DOMContentLoaded', () => {
    const c = document.createElement('div');
    Object.assign(c.style, { position: 'fixed', left: '0', top: '0', width: '20px', height: '28px', background: '#fff', zIndex: 99, pointerEvents: 'none', clipPath: 'polygon(0 0,0 82%,24% 64%,42% 100%,58% 92%,41% 58%,72% 58%)', transform: 'translate(-50px,-50px)', filter: 'drop-shadow(0 0 1px #000)' });
    document.body.append(c);
    const m = (e) => { c.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; };
    addEventListener('pointermove', m); addEventListener('pointerdown', m);
  });
};
async function graba(nombre, opciones, guion, azar) {
  const dir = `capturas/${nombre}`; mkdirSync(dir, { recursive: true });
  const c = await b.newContext({ ...opciones, bypassCSP: true });
  if (!opciones.isMobile) await c.addInitScript(CURSOR);
  if (azar !== undefined) await c.addInitScript((v) => { const r = Math.random; let n = 0; Math.random = () => (n++ < 400 ? v : r()); }, azar);
  const g = await c.newPage();
  const cdp = await c.newCDPSession(g);
  const cuadros = []; let vivo = false;
  cdp.on('Page.screencastFrame', async (f) => {
    if (vivo) { const n = `${String(cuadros.length).padStart(5, '0')}.jpg`; writeFileSync(`${dir}/${n}`, Buffer.from(f.data, 'base64')); cuadros.push([n, f.metadata.timestamp]); }
    await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: 3000, maxHeight: 3000 });
  await guion(g, () => { vivo = true; }, () => { vivo = false; });
  await c.close();
  let t = '';
  cuadros.forEach(([n, a], i) => { const d = i + 1 < cuadros.length ? cuadros[i + 1][1] - a : 0.1; t += `file '${n}'\nduration ${Math.min(1.2, Math.max(0.001, d)).toFixed(4)}\n`; });
  writeFileSync(`${dir}/lista.txt`, t); console.log(nombre, cuadros.length, 'cuadros');
}
const lista = (g) => g.waitForSelector('[data-helyx].lista', { timeout: 20000 });
const libre = (g) => g.waitForFunction(() => document.querySelector('[data-helyx]').dataset.pose?.startsWith('mirada'), null, { timeout: 15000 });
async function compu(g, on, off) {
  await g.goto(`${U}/es/about`); on(); await lista(g); await espera(1200); await libre(g); await espera(300);
  const c = await g.locator('[data-helyx]').boundingBox(); const cx = c.x + 89, cy = c.y + 116;
  // El cursor siempre dentro del recorte del video (los 800 x 450 de la esquina).
  const va = async (x, y, ms) => { const [x0, y0] = pos; const n = Math.max(2, Math.round(ms / 33)); for (let i = 1; i <= n; i++) { const t = i / n, e = t * t * (3 - 2 * t); await g.mouse.move(x0 + (x - x0) * e, y0 + (y - y0) * e); await espera(26); } pos = [x, y]; };
  let pos = [760, 780]; await g.mouse.move(...pos);
  await va(740, 640, 900); await espera(500); await va(820, 440, 900); await espera(400); await va(1290, 400, 1300); await espera(500); await va(1400, 420, 500); await espera(400); await va(900, 700, 1300); await espera(400);
  await va(cx - 24, cy + 4, 900); await espera(900); await libre(g);
  for (let k = 0; k < 2; k++) { await g.mouse.click(cx - 24 + k * 6, cy + 4); await espera(500); await libre(g); await espera(300); }
  await va(cx - 130, cy - 20, 500); await espera(1200); await va(cx - 60, cy - 120, 500); await espera(1300); await va(cx + 45, cy - 110, 500); await espera(1500); await libre(g);
  await va(1000, 560, 700);
  for (let i = 0; i < 26; i++) { await g.mouse.wheel(0, 70); await espera(55); }
  await espera(700); for (let i = 0; i < 14; i++) { await g.mouse.wheel(0, -90); await espera(55); } await espera(900);
  off();
}
async function celular(g, on, off) {
  await g.goto(`${U}/es/about`); on(); await lista(g); await espera(2200);
  const baja = async (n, d) => { for (let i = 0; i < n; i++) { await g.evaluate((y) => window.scrollBy(0, y), d); await espera(33); } };
  await baja(30, 14); await espera(1400); await baja(30, 14); await espera(1200); await baja(16, -14); await espera(1200);
  const fin = await g.evaluate(() => document.documentElement.scrollHeight - innerHeight - scrollY); await baja(40, Math.ceil(fin / 40)); await espera(1500); await libre(g);
  const c = await g.locator('[data-cuerpo]').boundingBox();
  for (let k = 0; k < 2; k++) { await g.touchscreen.tap(c.x + c.width * 0.25, c.y + c.height * 0.3); await espera(900); await libre(g); await espera(300); }
  off();
}
const tel = { ...devices['iPhone 13'], defaultBrowserType: undefined };
await graba('compu', { viewport: { width: 1440, height: 810 }, deviceScaleFactor: 1 }, compu, 0.2);
await graba('celular', { ...tel, deviceScaleFactor: 2 }, celular);
// Capturas fijas
const foto = async (n, o, path, y = 0) => { const c = await b.newContext(o); const g = await c.newPage(); await g.goto(U + path); await lista(g).catch(() => {}); if (y) await g.evaluate((v) => window.scrollTo(0, v < 0 ? 1e6 : v), y); await espera(2600); await g.screenshot({ type: 'jpeg', quality: 88, path: `capturas/${n}.jpg` }); await c.close(); };
const pc = { viewport: { width: 1440, height: 810 } };
await Promise.all([foto('inicio-pc', pc, '/es'), foto('proyectos-pc-1280', { viewport: { width: 1280, height: 720 } }, '/es/projects', 700), foto('pie-pc', pc, '/es/about', -1), foto('arabe-pc', pc, '/ar/about'), foto('contacto-pc', pc, '/es/contact', -1), foto('contacto-cel', tel, '/es/contact', -1), foto('inicio-1280', { viewport: { width: 1280, height: 720 } }, '/es')]);
await Promise.all([foto('inicio-cel', tel, '/es'), foto('sobre-cel', tel, '/es/about', 500), foto('pie-cel', tel, '/es/about', -1), foto('arabe-cel', tel, '/ar/projects', -1)]);
{ const c = await b.newContext({ viewport: { width: 1440, height: 810 }, deviceScaleFactor: 3 }); const g = await c.newPage(); await g.goto(`${U}/es/about`); await lista(g); await espera(1500); await g.locator('header.top').screenshot({ path: 'capturas/encabezado.png', clip: undefined }); await g.screenshot({ path: 'capturas/esquina.png', clip: { x: 1200, y: 600, width: 240, height: 210 } }); await c.close(); }
await b.close();
