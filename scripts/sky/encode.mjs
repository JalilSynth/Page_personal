/**
 * Codifica las 6 caras de bake.py en un cubemap KTX2 (Basis Universal, ETC1S o UASTC).
 *
 * Usa el encoder WASM de Basis Universal (Apache-2.0) que trae la devDependency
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
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

const { values: a } = parseArgs({
  options: {
    basis: { type: 'string', default: fileURLToPath(new URL('../../node_modules/ktx2-encoder/dist/basis/basis_encoder.js', import.meta.url)) },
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
const { default: BASIS } = await import(pathToFileURL(a.basis).href);
const basis = await BASIS();
basis.initializeBasis();
const enc = new basis.BasisEncoder();
try {
  enc.setCreateKTX2File(true);
  const only = a.face === undefined ? null : Number(a.face);
  // 2: cBASISTexTypeCubemapArray (6 caras en orden +X, −X, +Y, −Y, +Z, −Z); 0: 2D (una cara).
  enc.setTexType(only === null ? 2 : 0);
  enc.setUASTC(a.mode === 'uastc');
  enc.setMipGen(true);
  enc.setYFlip(false);
  (enc.setKTX2AndBasisSRGBTransferFunc ?? enc.setKTX2SRGBTransferFunc).call(enc, true);
  enc.setPerceptual(true);
  if (a.mode === 'uastc') {
    enc.setKTX2UASTCSupercompression(true); // Zstandard
    enc.setRDOUASTC(true);
    enc.setRDOUASTCQualityScalar(Number(a.quality) / 100);
  } else {
    enc.setQualityLevel(Number(a.quality));
    (enc.setETC1SCompressionLevel ?? enc.setCompressionLevel).call(enc, 2);
  }
  const faces = only === null ? [0, 1, 2, 3, 4, 5] : [only];
  faces.forEach((f, slice) => {
    const px = readFileSync(join(a.faces, `face${f}.rgba`));
    if (px.length !== n * n * 4) throw new Error(`face${f}: tamaño ${px.length}, se esperaba ${n * n * 4}`);
    if (!enc.setSliceSourceImage(slice, new Uint8Array(px), n, n, 0)) throw new Error(`face${f}: setSliceSourceImage falló`);
  });
  let cap = n * n * 4 * faces.length * 2;
  let len = 0;
  let buf;
  for (let k = 0; k < 2 && !len; k++, cap *= 2) {
    buf = new Uint8Array(cap);
    len = enc.encode(buf);
  }
  if (!len) throw new Error('encode() devolvió 0');
  writeFileSync(a.out, buf.subarray(0, len));
  console.log(`${a.out}: ${(len / 1024).toFixed(0)} KB (${a.mode}, q ${a.quality})`);
} finally {
  enc.delete();
}
