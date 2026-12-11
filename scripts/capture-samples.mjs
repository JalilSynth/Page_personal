// Genera las capturas de las tarjetas de /samples desde las propias demos (astro preview en :4321).
// Uso: npm run build && npx astro preview --port 4321 (otra terminal) && node scripts/capture-samples.mjs
import { chromium } from '@playwright/test';
const base = process.env.BASE_URL ?? 'http://localhost:4321';
const shots = [{ slug: 'tierra-alta', path: '/es/muestras/tierra-alta' }, { slug: 'clinica-alba', path: '/es/muestras/clinica-alba' }, { slug: 'grupo-basalto', path: '/es/muestras/grupo-basalto' }, { slug: 'rivera-ochoa', path: '/es/muestras/rivera-ochoa' }, { slug: 'academia-polar', path: '/es/muestras/academia-polar' }, { slug: 'cafecito-riquito', path: '/es/muestras/cafecito-riquito' }, { slug: 'ultraviola', path: '/es/muestras/ultraviola#diseno' }, { slug: 'umbral-nori', path: '/es/muestras/umbral-nori' }];
const only = process.argv[2]; // opcional: solo esa demo (slug)
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
for (const s of shots.filter((x) => !only || x.slug === only)) {
  await page.goto(base + s.path, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1200); // deja terminar las animaciones de entrada
  await page.screenshot({ path: `src/assets/samples/${s.slug}.png`, clip: { x: 0, y: 0, width: 1280, height: 800 } });
  console.log('ok', s.slug);
}
await browser.close();
