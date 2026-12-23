/**
 * Trae la página de Inkeleon (github.com/JalilSynth/inkeleon) a este sitio, sin tocar su editor:
 *   node scripts/inkeleon-sync.mjs --src <carpeta del repo clonado>
 * Copia app/static a public/inkeleon/v1/ con las rutas cambiadas y deja el <body> en src/inkeleon/body.html,
 * que monta src/pages/demos/inkeleon/app.astro. El servidor de Python lo reemplaza src/scripts/inkeleon-local.ts.
 * Si cambia algo ya publicado, sube la carpeta a v2 (caché inmutable en public/_headers).
 */
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const src = process.argv[process.argv.indexOf('--src') + 1];
if (!process.argv.includes('--src') || !src) throw new Error('Falta --src <carpeta del repo inkeleon>');
const BASE = '/inkeleon/v1';
const from = join(src, 'app/static');
const out = join('public', BASE);

/** Cambia un texto y falla si ya no está: así un cambio en Inkeleon no se cuela a medias. */
function swap(text, pairs) {
  for (const [a, b] of pairs) {
    if (!text.includes(a)) throw new Error(`No encontré «${a.slice(0, 60)}» en la fuente`);
    text = text.replaceAll(a, b);
  }
  return text;
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const item of ['fonts', 'katex', 'icon.svg', 'icons.svg', 'prefs.js']) cpSync(join(from, item), join(out, item), { recursive: true });
writeFileSync(join(out, 'app.js'), swap(readFileSync(join(from, 'app.js'), 'utf8'), [['"/katex/', `"${BASE}/katex/`]]));
writeFileSync(join(out, 'style.css'), swap(readFileSync(join(from, 'style.css'), 'utf8'), [['url("/fonts/', `url("${BASE}/fonts/`]]));
// El CI no deja publicar correos: el de un autor en los avisos se escribe con (at).
writeFileSync(join(out, 'THIRD_PARTY_NOTICES.txt'), readFileSync(join(src, 'THIRD_PARTY_NOTICES.md'), 'utf8').replace(/@(?=gmail\.)/g, ' (at) '));

const html = readFileSync(join(from, 'index.html'), 'utf8');
const body = html.slice(html.indexOf('<body>') + 6, html.indexOf('</body>')).replace(/\s*<script src="\/app\.js"[^>]*><\/script>/, '');
if (body.includes('<script')) throw new Error('El <body> trae scripts que no esperaba');
mkdirSync('src/inkeleon', { recursive: true });
writeFileSync('src/inkeleon/body.html', swap(body, [
  ['href="/icons.svg#', `href="${BASE}/icons.svg#`],
  ['Public demo. Anyone can enter as any user, so do not write real or private data.', 'Demo inside your browser. What you write stays on this device and is not sent to any server.'],
]).trim() + '\n');
const commit = execFileSync('git', ['-C', src, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
writeFileSync('src/inkeleon/source.json', JSON.stringify({ repo: 'https://github.com/JalilSynth/inkeleon', commit }, null, 2) + '\n');
console.log(`Inkeleon ${commit.slice(0, 7)} → ${out}`);
