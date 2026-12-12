/**
 * Texturas de la portada 3D de «Un cafecito riquito riquito»: pasa los PNG que deja tools/blender/cafecito.py a
 * WebP (sharp) para el sitio. El mapa de normales va con más calidad: la compresión con pérdida lo ensucia antes.
 *
 *   node tools/blender/cafecito-textures.mjs --in referencias/cafecito/v1 --out public/models/cafecito/v1
 */
import { mkdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import sharp from 'sharp';

const { values: a } = parseArgs({ options: { in: { type: 'string' }, out: { type: 'string' } } });
if (!a.in || !a.out) throw new Error('uso: --in referencias/cafecito/v1 --out public/models/cafecito/v1');
mkdirSync(a.out, { recursive: true });
const jobs = [['cup', 78], ['plate', 78], ['croissant', 80], ['croissant-n', 88]];
let total = 0;
for (const [name, quality] of jobs) {
  const out = join(a.out, `${name}.webp`);
  await sharp(join(a.in, `${name}.png`)).webp({ quality, effort: 6, smartSubsample: true }).toFile(out);
  const kb = statSync(out).size / 1024;
  total += kb;
  console.log(`${out}: ${kb.toFixed(1)} KB`);
}
console.log(`texturas: ${total.toFixed(1)} KB`);
