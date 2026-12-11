/**
 * Convierte los renders PNG (fondo transparente) de Ultraviola a AVIF y WebP de 600 y 900 px con sharp.
 * Nombres de salida: <vista>-600.avif, <vista>-900.webp, etc. (los que lee src/lib/ultraviola.ts).
 *
 *   node tools/blender/stills.mjs --in referencias/ultraviola/v1 --out public/samples/ultraviola/v1
 */
import { mkdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import sharp from 'sharp';

const { values: a } = parseArgs({
  options: {
    in: { type: 'string' },
    out: { type: 'string' },
    views: { type: 'string', default: 'poster,front,profile,back,top' },
  },
});
if (!a.in || !a.out) throw new Error('uso: --in carpeta-de-renders --out carpeta-publica');
mkdirSync(a.out, { recursive: true });

for (const view of a.views.split(',')) {
  for (const size of [600, 900]) {
    const img = sharp(join(a.in, `${view}.png`)).resize(size, size, { fit: 'inside' });
    const avif = join(a.out, `${view}-${size}.avif`);
    const webp = join(a.out, `${view}-${size}.webp`);
    await img.clone().avif({ quality: 55, effort: 6 }).toFile(avif);
    await img.clone().webp({ quality: 80, alphaQuality: 90, effort: 6 }).toFile(webp);
    console.log(`${view}-${size}: avif ${(statSync(avif).size / 1024).toFixed(1)} KB, webp ${(statSync(webp).size / 1024).toFixed(1)} KB`);
  }
}
