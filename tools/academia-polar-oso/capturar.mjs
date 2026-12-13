/**
 * Captura el osito 3D de Academia Polar con la escena real (src/scene/polar-oso-scene.ts) en Chromium sin interfaz.
 *
 *   node tools/academia-polar-oso/capturar.mjs poster            → public/samples/academia-polar/v3/oso-{400,600}.{avif,webp}
 *   node tools/academia-polar-oso/capturar.mjs gif <carpeta>     → cuadros PNG del saludo (24 fps, 7.5 s) para armar un GIF
 *
 * El póster es el cuadro 0 en reposo, así el canvas se funde sobre él sin salto. Levanta su propio Vite (sin Astro).
 * Si Playwright no encuentra su navegador, pasa la ruta en CHROMIUM (p. ej. /opt/pw-browsers/chromium).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { createServer } from 'vite';

const [modo = 'poster', salida = 'referencias/academia-polar/oso-gif'] = process.argv.slice(2);
const server = await createServer({ root: process.cwd(), server: { port: 5199, strictPort: true }, logLevel: 'error', configFile: false });
await server.listen();
const browser = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 600, height: 720 } });
  page.on('pageerror', (e) => console.error(e));
  await page.goto(`http://localhost:5199/tools/academia-polar-oso/escena.html${modo === 'poster' ? '?dpr=2' : ''}`);
  await page.waitForFunction(() => window.listo, null, { timeout: 60_000 });
  const png = async (t, s, px = 0, py = 0) => Buffer.from((await page.evaluate(([t, s, px, py]) => window.cuadro(t, s, px, py), [t, s, px, py])).split(',')[1], 'base64');
  if (modo === 'poster') {
    const base = await png(0, -1);
    const dir = 'public/samples/academia-polar/v3';
    mkdirSync(dir, { recursive: true });
    for (const w of [400, 600]) {
      const img = sharp(base).resize(w, Math.round((w * 6) / 5));
      await img.clone().avif({ quality: 62, effort: 7 }).toFile(`${dir}/oso-${w}.avif`);
      await img.clone().webp({ quality: 82, alphaQuality: 90 }).toFile(`${dir}/oso-${w}.webp`);
    }
    console.log(`póster en ${dir}`);
  } else {
    mkdirSync(salida, { recursive: true });
    let i = 0;
    for (let t = 0; t <= 7.5 + 1e-6; t += 1 / 24) {
      // Reposo 1 s, saludo, y al final mira hacia un puntero que se mueve.
      const px = t > 4.6 ? 0.85 * Math.sin((t - 4.6) * 2.2) : 0, py = t > 4.6 ? 0.3 * Math.sin((t - 4.6) * 1.3) : 0;
      writeFileSync(`${salida}/f${String(i++).padStart(4, '0')}.png`, await png(t, t - 1, px, py));
    }
    console.log(`${i} cuadros en ${salida}`);
  }
} finally {
  await browser.close();
  await server.close();
}
