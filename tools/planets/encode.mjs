/**
 * Codifica las texturas de tools/planets/bake.py a KTX2 ETC1S (con mipmaps) en public/planets/v1/.
 *
 *   node tools/planets/encode.mjs --in referencias/planetas-bake --out public/planets/v1 [--quality 200]
 *
 * Todas son sRGB salvo el alfa de la Tierra (especular y nubes), que es dato: ETC1S guarda el alfa
 * en una segunda rebanada sin curva sRGB, así que sirve tal cual.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { encodeKtx2 } from '../lib/ktx2-encode.mjs';

const { values: a } = parseArgs({
  options: {
    in: { type: 'string', default: 'referencias/planetas-bake' },
    out: { type: 'string', default: 'public/planets/v1' },
    quality: { type: 'string', default: '200' },
  },
});
mkdirSync(a.out, { recursive: true });
const meta = JSON.parse(readFileSync(join(a.in, 'meta.json'), 'utf8'));
let mobile = 0, desktop = 0;
const sizes = {};
for (const [key, [w, h]] of Object.entries(meta)) {
  const px = new Uint8Array(readFileSync(join(a.in, `${key}.rgba`)));
  const out = await encodeKtx2({ slices: [px], width: w, height: h, mode: 'etc1s', quality: Number(a.quality), srgb: true });
  writeFileSync(join(a.out, `${key}.ktx2`), out);
  sizes[key] = out.length;
  console.log(`${key}: ${(out.length / 1024).toFixed(0)} KB`);
}
// móvil: todo en 1K; escritorio grande: 2K donde existe
for (const key of Object.keys(sizes)) {
  if (!key.endsWith('-2k')) mobile += sizes[key];
  const k2 = key.replace(/-1k$/, '-2k');
  if (!key.endsWith('-2k')) desktop += sizes[k2] ?? sizes[key];
}
console.log(`total móvil ${(mobile / 1024).toFixed(0)} KB · escritorio 2K ${(desktop / 1024).toFixed(0)} KB`);
