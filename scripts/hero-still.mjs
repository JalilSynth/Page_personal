// Foto fija de la escena 3D del hero: el placeholder que se ve mientras carga three.js y el fondo de las tarjetas OG.
// Uso: npm run build && npx astro preview --port 4321 (otra terminal; en dev el lector KTX2 no carga y salen planetas sin textura) && node scripts/hero-still.mjs [carpeta]
// En la nube: CHROMIUM_PATH=/opt/pw-browsers/chromium node scripts/hero-still.mjs
// Salida: public/hero/<carpeta>/scene-{1920,2880}.webp (escritorio), scene-m-{860,1290}.webp (móvil, marco de 440 px)
// y src/assets/og-scene.jpg (recorte 1200×630 alrededor del Sol). Si cambia la escena, se vuelve a correr con
// una carpeta nueva (v2, v3…) y se actualiza HERO_STILL en src/lib/hero-still.ts: la carpeta es la versión del caché.
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';

const base = process.env.BASE_URL ?? 'http://localhost:4321';
const dir = process.argv[2] ?? 'v1';
const out = `public/hero/${dir}`;
mkdirSync(out, { recursive: true });
mkdirSync('src/assets', { recursive: true });
const exe = process.env.CHROMIUM_PATH;
const browser = await chromium.launch(exe
  ? { executablePath: exe, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }
  : { args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] });

/** Escena viva, animada unos segundos (protuberancias del Sol), sin texto encima; devuelve el PNG del marco inicial. */
async function shot(viewport, dsf) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: dsf, bypassCSP: true });
  await page.addInitScript(() => localStorage.removeItem('mrjalil:hero-paused'));
  await page.goto(`${base}/es/`, { waitUntil: 'load' });
  await page.mouse.move(5, viewport.height - 5);
  await page.mouse.wheel(0, 1); // primer gesto: en móvil la escena espera a uno
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForSelector('[data-hero].is-live.is-sky', { timeout: 120_000 });
  await page.waitForTimeout(8000);
  // Sin texto ni HUD, pero con la placa en su lugar (el encuadre de la cámara la toma en cuenta).
  await page.addStyleTag({ content: '.hero__inner, header.top, .hero__tools { visibility: hidden !important; } .hero__inner * { visibility: hidden !important; }' });
  await page.waitForTimeout(300);
  const box = await page.locator('[data-hero-canvas]').boundingBox();
  // En móvil el marco inicial mide --hero-frame0 (440 px) aunque el canvas ya haya crecido con el primer gesto.
  const f0 = await page.locator('[data-hero-canvas]').evaluate((c) => parseFloat(getComputedStyle(c).getPropertyValue('--hero-frame0')));
  if (f0 > 0) box.height = Math.min(box.height, f0);
  const png = await page.screenshot({ clip: box });
  await page.close();
  return { png, box };
}

// Escritorio: 1920×1080 (el canvas mide 1920×819 con el tope de alto del hero).
const desk = await shot({ width: 1920, height: 1080 }, 1.5);
await sharp(desk.png).webp({ quality: 80 }).toFile(`${out}/scene-2880.webp`);
await sharp(desk.png).resize({ width: 1920 }).webp({ quality: 80 }).toFile(`${out}/scene-1920.webp`);
// OG: 1200×630 con el Sol a la derecha (~x 985; en el marco de 1920×819 está en ~1384,326), lejos del texto.
const k = 1.5;
await sharp(desk.png).extract({ left: Math.round(400 * k), top: Math.round(10 * k), width: Math.round(1200 * k), height: Math.round(630 * k) })
  .resize({ width: 1200 }).jpeg({ quality: 88, mozjpeg: true }).toFile('src/assets/og-scene.jpg');
// Móvil: 430 px de ancho, marco de 440 px.
const mob = await shot({ width: 430, height: 932 }, 3);
await sharp(mob.png).webp({ quality: 80 }).toFile(`${out}/scene-m-1290.webp`);
await sharp(mob.png).resize({ width: 860 }).webp({ quality: 80 }).toFile(`${out}/scene-m-860.webp`);
console.log('escritorio', desk.box, 'móvil', mob.box);
await browser.close();
