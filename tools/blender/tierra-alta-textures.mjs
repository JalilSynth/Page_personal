/**
 * Texturas del visor 3D de «Tierra Alta»: pasa los PNG que deja tools/blender/tierra-alta.py a WebP (sharp).
 * Color y normales a 1024 px; la rugosidad (en gris: three la lee del canal G) a 512 px, que casi no tiene detalle.
 * En los textiles el mapa de normales es la trama que se repite (256 px).
 *
 *   node tools/blender/tierra-alta-textures.mjs --in referencias/tierra-alta/v1 --out public/models/tierra-alta/v1
 */
import { mkdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import sharp from 'sharp';

const { values: a } = parseArgs({ options: { in: { type: 'string' }, out: { type: 'string' } } });
if (!a.in || !a.out) throw new Error('uso: --in referencias/tierra-alta/v1 --out public/models/tierra-alta/v1');
mkdirSync(a.out, { recursive: true });
const slugs = ['jarron-ceniza', 'cuenco-maiz', 'plato-sol-bajo', 'jarra-olivo', 'taza-barro-par', 'canasta-palma', 'charola-carrizo',
  'mantel-surco', 'camino-trama', 'rebozo-alba', 'tapete-rombos', 'funda-aurora'];
const fibers = new Set(['canasta-palma', 'charola-carrizo']); // tejido muy fino: a 1024 px el WebP pesa 200–350 KB
const textiles = new Set(['mantel-surco', 'camino-trama', 'rebozo-alba', 'tapete-rombos', 'funda-aurora']);
const jobs = [['', 80, 1024], ['-n', 85, 1024], ['-r', 80, 512]];
let total = 0;
for (const slug of slugs) {
  for (const [suffix, quality, s0] of jobs) {
    const size = suffix === '-n' && textiles.has(slug) ? 256 : suffix === '-n' && fibers.has(slug) ? 512 : s0;
    const out = join(a.out, `${slug}${suffix}.webp`);
    let img = sharp(join(a.in, `${slug}${suffix}.png`)).resize(size, size);
    if (suffix === '-r') img = img.greyscale();
    await img.webp({ quality, effort: 6, smartSubsample: suffix === '' }).toFile(out);
    const kb = statSync(out).size / 1024;
    total += kb;
    console.log(`${out}: ${kb.toFixed(1)} KB`);
  }
}
console.log(`texturas: ${total.toFixed(1)} KB`);
