// Genera las capturas de las tarjetas de /samples desde las propias demos (astro preview; BASE_URL para otro puerto).
// Uso: npm run build && npx astro preview --port 4321 (otra terminal) && node scripts/capture-samples.mjs [slug]
// En la nube: CHROMIUM_PATH=/opt/pw-browsers/chromium node scripts/capture-samples.mjs
// Cada muestra se captura en su momento 3D más vistoso: se desplaza hasta la escena, se dispara el
// primer gesto (algunas escenas arrancan con él) y se espera a `.is-3d` antes de la foto.
import { chromium } from '@playwright/test';
const base = process.env.BASE_URL ?? 'http://localhost:4321';
// scroll: selector de la escena; at: 0..1 avance dentro de su recorrido (top de la escena → fin).
const shots = [
  { slug: 'tierra-alta', path: '/es/muestras/tierra-alta' },
  { slug: 'clinica-alba', path: '/es/muestras/clinica-alba' },
  { slug: 'grupo-basalto', path: '/es/muestras/grupo-basalto' },
  { slug: 'rivera-ochoa', path: '/es/muestras/rivera-ochoa', y: 0.22 },
  { slug: 'academia-polar', path: '/es/muestras/academia-polar', wait: 3200 },
  { slug: 'cafecito-riquito', path: '/es/muestras/cafecito-riquito', y: 1.15 },
  { slug: 'ultraviola', path: '/es/muestras/ultraviola#diseno' },
  { slug: 'umbral-nori', path: '/es/muestras/umbral-nori' },
];
const only = process.argv[2];
// En la nube (sin GPU): CHROMIUM_PATH=/opt/pw-browsers/chromium usa SwiftShader en lugar de D3D11.
const exe = process.env.CHROMIUM_PATH;
const browser = await chromium.launch(exe
  ? { executablePath: exe, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }
  : { args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] });
for (const s of shots.filter((x) => !only || x.slug === only)) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await page.goto(base + s.path, { waitUntil: 'networkidle' });
  await page.mouse.move(640, 400);
  await page.mouse.wheel(0, 1); // primer gesto
  if (s.scroll) {
    await page.evaluate(({ sel, at }) => {
      const el = document.querySelector(sel); const r = el.getBoundingClientRect();
      const top = r.top + scrollY - innerHeight * 0.15;
      scrollTo(0, top + (r.height * 0.6) * at);
    }, { sel: s.scroll, at: s.at });
  } else if (s.y) {
    await page.evaluate((f) => scrollTo(0, innerHeight * f), s.y);
  }
  await page.waitForSelector('.is-3d', { state: 'attached', timeout: 12000 }).catch(() => {});
  await page.waitForTimeout(s.wait ?? 1800);
  await page.screenshot({ path: `src/assets/samples/${s.slug}.png` });
  console.log('ok', s.slug);
  await page.close();
}
await browser.close();
