// TEMPORAL: capturas de un idioma. node .prueba/capturas.mjs <idioma>
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
const lang = process.argv[2];
const PAGES = ['', '/about', '/projects', '/services', '/services/forecasting', '/quantum-ai', '/activities', '/contact', '/samples', '/now', '/credits', '/demos/kpi-dashboard', '/demos/forecast-lab', '/demos/inmuebles-dinamicos', '/demos/inkeleon', '/404'];
const pages = ['en', 'es'].includes(lang) ? ['', '/services/forecasting'] : PAGES;
mkdirSync('capturas', { recursive: true });
const b = await chromium.launch();
for (const [dev, o] of [['pc', { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 }], ['cel', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }]]) {
  const ctx = await b.newContext({ ...o, timezoneId: 'America/Mexico_City' });
  const full = await b.newContext({ ...o, deviceScaleFactor: 1 });
  for (const p of pages) try {
    const url = `http://localhost:4321${lang === 'en' ? p || '/' : `/${lang}${p}`}`;
    const name = `capturas/${lang}${p.replace(/\//g, '_') || '_inicio'}-${dev}`;
    const pg = await ctx.newPage();
    await pg.goto(url);
    await pg.evaluate(() => document.fonts.ready);
    if (p === '' && dev === 'cel') await pg.touchscreen.tap(200, 150);
    await pg.waitForTimeout(p === '' ? 6000 : p.includes('inmuebles') ? 15000 : 900);
    await sharp(await pg.screenshot()).webp({ quality: 72 }).toFile(`${name}.webp`);
    if (p === '/about') {
      await pg.locator('header details[data-langsel] summary').first().click();
      await pg.waitForTimeout(300);
      await sharp(await pg.screenshot()).webp({ quality: 70 }).toFile(`capturas/${lang}_menu-${dev}.webp`);
    }
    await pg.close();
    const pf = await full.newPage();
    await pf.goto(url);
    const h = await pf.evaluate(async () => {
      await document.fonts.ready;
      for (let y = 0; y < document.body.scrollHeight; y += 700) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); }
      window.scrollTo(0, 0);
      return document.documentElement.scrollHeight;
    });
    await pf.waitForTimeout(400);
    // Tiras de hasta 2400 px de alto.
    const img = await pf.screenshot({ fullPage: true, clip: { x: 0, y: 0, width: o.viewport.width, height: Math.min(h, 14000) } });
    for (let i = 0, y = 0; y < Math.min(h, 14000); i++, y += 2400) await sharp(img).extract({ left: 0, top: y, width: o.viewport.width, height: Math.min(2400, Math.min(h, 14000) - y) }).webp({ quality: 45 }).toFile(`${name}-t${i}.webp`);
    await pf.close();
  } catch (e) { console.log('FALLA', dev, p, String(e).slice(0, 200)); }
}
await b.close();
