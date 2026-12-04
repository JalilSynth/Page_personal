/**
 * Tarjetas para redes (og:image / twitter:image), 1200×630, una por idioma:
 * public/og/<lang>.png con el nombre, el rol (`meta.role`) y mrjalil.com, en el
 * estilo del sitio (fondo de la escena, Saira, órbitas HUD).
 *
 *   node scripts/og-images.mjs
 *
 * Se vuelve a correr si cambia `meta.role` en algún idioma (la prueba e2e de SEO
 * compara el texto alternativo con el rol de cada página).
 */
import { chromium } from '@playwright/test';
import { readFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');

/** `meta.role` de cada idioma, leído de los diccionarios (ui.ts tiene en y es; el resto, locales/). */
const ui = read('src/i18n/ui.ts');
const roles = {
  en: ui.match(/'meta\.role': '([^']+)'/g)[0].split("'")[3],
  es: ui.match(/'meta\.role': '([^']+)'/g)[1].split("'")[3],
};
for (const l of ['pt', 'fr', 'de']) roles[l] = JSON.parse(read(`src/i18n/locales/${l}.ts`).match(/"meta\.role": ("[^"]+")/)[1]);

/** Fuentes incrustadas (data URL): setContent no puede cargar archivos locales. */
const font = (pkg, file) => `data:font/woff2;base64,${readFileSync(join(root, 'node_modules/@fontsource', pkg, 'files', file)).toString('base64')}`;
const tokens = read('src/styles/tokens.css');
const tok = (name) => tokens.match(new RegExp(`--${name}:\\s*([^;]+);`))[1].trim();
const c = { bg: tok('color-bg'), text: tok('color-text'), text2: tok('color-text-2'), line: tok('color-line'), primary: tok('color-primary'), accent: tok('color-accent'), sun: tok('scene-sun') };

const page = (role) => `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: 'Saira Condensed'; font-weight: 700; src: url('${font('saira-condensed', 'saira-condensed-latin-700-normal.woff2')}'); }
@font-face { font-family: 'Saira'; font-weight: 500; src: url('${font('saira', 'saira-latin-500-normal.woff2')}'); }
html, body { margin: 0; }
body { width: 1200px; height: 630px; background: ${c.bg}; color: ${c.text}; position: relative; overflow: hidden; font-family: 'Saira', sans-serif; }
svg { position: absolute; inset: 0; }
.txt { position: absolute; left: 80px; top: 112px; width: 640px; }
.eyebrow { font: 500 22px/1 ui-monospace, 'Cascadia Mono', Consolas, monospace; letter-spacing: 0.14em; color: ${c.primary}; text-transform: uppercase; }
h1 { margin: 22px 0 0; font: 700 112px/0.92 'Saira Condensed', sans-serif; text-transform: uppercase; letter-spacing: 0.01em; }
p { margin: 28px 0 0; font-size: 32px; line-height: 1.25; color: ${c.accent}; max-width: 600px; text-wrap: balance; }
.nw { white-space: nowrap; }
.url { position: absolute; left: 80px; bottom: 64px; font: 500 24px/1 ui-monospace, 'Cascadia Mono', Consolas, monospace; letter-spacing: 0.08em; color: ${c.text2}; }
.frame { position: absolute; inset: 28px; border: 1px solid ${c.line}; }
</style></head><body>
<svg width="1200" height="630" viewBox="0 0 1200 630" aria-hidden="true">
  <g fill="none" stroke="${c.line}" stroke-width="1.5">
    ${[70, 120, 175, 240, 320, 410].map((r) => `<ellipse cx="1010" cy="330" rx="${r}" ry="${(r * 0.42).toFixed(1)}"/>`).join('')}
  </g>
  <circle cx="1010" cy="330" r="26" fill="${c.sun}"/>
  <circle cx="1010" cy="330" r="38" fill="none" stroke="${c.sun}" stroke-opacity="0.35" stroke-width="6"/>
  <circle cx="1130" cy="272" r="7" fill="${c.primary}"/>
  <circle cx="882" cy="394" r="11" fill="#e8b48a"/>
  <circle cx="1210" cy="420" r="9" fill="#e8d08a"/>
</svg>
<div class="frame"></div>
<div class="txt"><div class="eyebrow">mrjalil</div><h1>Jalil<br>Muñoz Robles</h1><p>${role.replace(/\S*-\S*/g, (w) => `<span class="nw">${w}</span>`)}</p></div>
<div class="url">mrjalil.com</div>
</body></html>`;

mkdirSync(join(root, 'public/og'), { recursive: true });
const browser = await chromium.launch();
const tab = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
for (const [lang, role] of Object.entries(roles)) {
  await tab.setContent(page(role), { waitUntil: 'load' });
  await tab.evaluate(() => document.fonts.ready);
  await tab.screenshot({ path: join(root, 'public/og', `${lang}.png`) });
  console.log(lang, role);
}
await browser.close();
