/**
 * Pasa a la web lo que deja tools/blender/muestras3d.py para una muestra:
 *   - <slug>.glb              → public/models/<muestra>/v1/<slug>.glb (cuantizado + meshopt, tools/gltf/pack-mesh.mjs)
 *   - <slug>-c/-n/-r.png      → public/models/<muestra>/v1/<slug>-c/-n/-r.webp (color y normales a 1024, rugosidad/metal a 512)
 *   - <slug>.png (captura)    → public/samples/<muestra>/v1/<slug>-600.webp y -1200.webp (con transparencia)
 *
 *   node tools/blender/muestras-assets.mjs --sample grupo-basalto --in referencias/grupo-basalto/v1 [--tex 1024]
 *   --trim: recorta el aire transparente alrededor de la pieza (y su sombra) y la deja cuadrada con 7 % de margen
 *           (miniaturas del menú, donde la pieza debe llenar la tarjeta).
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import sharp from 'sharp';

const { values: a } = parseArgs({ options: { sample: { type: 'string' }, in: { type: 'string' }, tex: { type: 'string', default: '1024' }, widths: { type: 'string', default: '600,1200' }, trim: { type: 'boolean', default: false } } });
if (!a.sample || !a.in) throw new Error('uso: --sample grupo-basalto --in referencias/grupo-basalto/v1');
const models = `public/models/${a.sample}/v1`;
const stills = `public/samples/${a.sample}/v1`;
mkdirSync(models, { recursive: true });
mkdirSync(stills, { recursive: true });
const tex = Number(a.tex);
const widths = a.widths.split(',').map(Number);
const kb = (f) => statSync(f).size / 1024;
let total = 0;

const slugs = readdirSync(a.in).filter((f) => /^[a-z0-9-]+\.png$/.test(f) && !/-(c|n|r)\.png$/.test(f)).map((f) => f.slice(0, -4));
async function still(slug) {
  const src = join(a.in, `${slug}.png`);
  if (!a.trim) return sharp(src).toBuffer();
  // caja de lo que se ve (alfa > 60: la pieza y el centro de su sombra; el halo muy tenue de la sombra no cuenta)
  const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let x0 = info.width, y0 = info.height, x1 = 0, y1 = 0;
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
    if (data[(y * info.width + x) * 4 + 3] > 60) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const side = Math.round(Math.max(x1 - x0, y1 - y0) * 1.14);
  const l = Math.round(cx - side / 2), t = Math.round(cy - side / 2);
  // recorte cuadrado centrado; lo que caiga fuera del lienzo se rellena transparente
  const pad = Math.max(0, -l, -t, l + side - info.width, t + side - info.height);
  const big = await sharp(src).extend({ top: pad, bottom: pad, left: pad, right: pad, background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  return sharp(big).extract({ left: l + pad, top: t + pad, width: side, height: side }).png().toBuffer();
}

for (const slug of slugs) {
  const img = await still(slug);
  for (const w of widths) {
    const out = join(stills, `${slug}-${w}.webp`);
    await sharp(img).resize({ width: w, height: a.trim ? w : undefined }).webp({ quality: 82, alphaQuality: 90, effort: 6 }).toFile(out);
    total += kb(out);
  }
  const glb = join(a.in, `${slug}.glb`);
  if (!existsSync(glb)) continue;
  const outGlb = join(models, `${slug}.glb`);
  execFileSync('node', ['tools/gltf/pack-mesh.mjs', '--in', glb, '--out', outGlb, '--qnor', '10', '--quv', '14'], { stdio: 'inherit' });
  total += kb(outGlb);
  for (const [suffix, size, quality] of [['-c', tex, 80], ['-n', tex, 85], ['-r', tex / 2, 80]]) {
    const out = join(models, `${slug}${suffix}.webp`);
    await sharp(join(a.in, `${slug}${suffix}.png`)).resize(size, size).webp({ quality, effort: 6, smartSubsample: suffix === '-c' }).toFile(out);
    total += kb(out);
  }
  console.log(`${slug}: listo`);
}
console.log(`${a.sample}: ${slugs.length} piezas, ${total.toFixed(0)} KB en total`);
