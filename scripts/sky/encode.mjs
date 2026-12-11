/**
 * Codifica las 6 caras de bake.py en un cubemap KTX2 (Basis Universal, ETC1S o UASTC).
 *
 * Codifica con tools/lib/ktx2-encode.mjs: el encoder WASM de Basis Universal (Apache-2.0) de la devDependency
 * `ktx2-encoder` 0.6.0 (MIT, versión exacta; aprobada por Jalil el 2026-12-10). Solo la usa
 * este script de bake: no entra al bundle del sitio. --basis permite otra copia del encoder.
 *
 *   node scripts/sky/encode.mjs --faces <carpeta cube-N> --size N \
 *     --out public/sky/sky-1k.ktx2 [--mode etc1s|uastc] [--quality 1..255]
 *
 * Las caras ya vienen en la convención de OpenGL (fila 0 arriba), sRGB: no se voltean.
 *
 * --face i: codifica solo esa cara como KTX2 2D. Se usa en 2K: el encoder WASM no pasa de
 * 12.6 Mpix por archivo (BASISU_ENCODER_MAX_SOURCE_IMAGE_PIXELS) y el cubo de 2K son 25 Mpix;
 * src/scene/ktx2.ts arma el cubemap con las 6 caras.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { encodeKtx2 } from '../../tools/lib/ktx2-encode.mjs';
import { parseArgs } from 'node:util';

const { values: a } = parseArgs({
  options: {
    basis: { type: 'string' },
    faces: { type: 'string' },
    size: { type: 'string' },
    out: { type: 'string' },
    mode: { type: 'string', default: 'etc1s' },
    quality: { type: 'string', default: '200' },
    face: { type: 'string' },
  },
});
if (!a.faces || !a.size || !a.out) throw new Error('faltan --faces, --size o --out');

const n = Number(a.size);
const only = a.face === undefined ? null : Number(a.face);
const faces = only === null ? [0, 1, 2, 3, 4, 5] : [only];
const slices = faces.map((f) => new Uint8Array(readFileSync(join(a.faces, `face${f}.rgba`))));
const out = await encodeKtx2({ slices, width: n, height: n, mode: a.mode, quality: Number(a.quality), basis: a.basis });
writeFileSync(a.out, out);
console.log(`${a.out}: ${(out.length / 1024).toFixed(0)} KB (${a.mode}, q ${a.quality})`);
