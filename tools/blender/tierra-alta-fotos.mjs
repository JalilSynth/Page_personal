/**
 * Fotos de catálogo de «Tierra Alta»: los renders <slug>-foto.png (Cycles, fondo transparente con sombra) que deja
 * `tools/blender/tierra-alta.py --stills` se ponen sobre el color de fondo de cada pieza (el mismo del visor 3D) y se
 * pasan a AVIF y WebP de 400 y 800 px.
 *
 *   node tools/blender/tierra-alta-fotos.mjs --in referencias/tierra-alta/v1 --out public/samples/tierra-alta/v1
 */
import { mkdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import sharp from 'sharp';

const { values: a } = parseArgs({ options: { in: { type: 'string' }, out: { type: 'string' } } });
if (!a.in || !a.out) throw new Error('uso: --in referencias/tierra-alta/v1 --out public/samples/tierra-alta/v1');
mkdirSync(a.out, { recursive: true });
// tono de cada pieza (src/lib/tierra-alta.ts) → fondo de su paleta (src/lib/tierra-alta-art.ts)
const BG = { 1: '#efe0cb', 2: '#e8e3cf', 3: '#e6d3c3', 4: '#e3e3cf', 5: '#ead8c4', 6: '#e2dccb' };
const TONE = {
  'jarron-ceniza': 1, 'cuenco-maiz': 2, 'plato-sol-bajo': 3, 'jarra-olivo': 4, 'taza-barro-par': 5, 'mantel-surco': 1, 'rebozo-alba': 6,
  'tapete-rombos': 3, 'funda-aurora': 2, 'camino-trama': 4, 'canasta-palma': 5, 'charola-carrizo': 6,
};
let total = 0;
for (const [slug, tone] of Object.entries(TONE)) {
  const flat = await sharp(join(a.in, `${slug}-foto.png`)).flatten({ background: BG[tone] }).toBuffer();
  for (const size of [400, 800]) {
    const img = sharp(flat).resize(size, size);
    const avif = join(a.out, `${slug}-${size}.avif`);
    const webp = join(a.out, `${slug}-${size}.webp`);
    await img.clone().avif({ quality: 52, effort: 6 }).toFile(avif);
    await img.clone().webp({ quality: 78, effort: 6 }).toFile(webp);
    total += statSync(avif).size + statSync(webp).size;
    console.log(`${slug}-${size}: avif ${(statSync(avif).size / 1024).toFixed(1)} KB, webp ${(statSync(webp).size / 1024).toFixed(1)} KB`);
  }
}
console.log(`fotos: ${(total / 1024).toFixed(1)} KB`);
