/**
 * Codifica las 6 caras de bake.py en un cubemap KTX2 (Basis Universal, ETC1S o UASTC).
 *
 * Sin dependencias del repo: usa el encoder WASM de Basis Universal (Apache-2.0) que trae
 * el paquete npm `ktx2-encoder` 0.6.0 (MIT). Bájalo fuera del repo con `npm pack ktx2-encoder@0.6.0`
 * y pasa la ruta de `package/dist/basis/basis_encoder.js` en --basis.
 *
 *   node scripts/sky/encode.mjs --basis <basis_encoder.js> --faces <carpeta cube-N> --size N \
 *     --out public/sky/sky-1k.ktx2 [--mode etc1s|uastc] [--quality 1..255]
 *
 * Las caras ya vienen en la convención de OpenGL (fila 0 arriba), sRGB: no se voltean.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

const { values: a } = parseArgs({
  options: {
    basis: { type: 'string' },
    faces: { type: 'string' },
    size: { type: 'string' },
    out: { type: 'string' },
    mode: { type: 'string', default: 'etc1s' },
    quality: { type: 'string', default: '200' },
  },
});
if (!a.basis || !a.faces || !a.size || !a.out) throw new Error('faltan --basis, --faces, --size o --out');

const n = Number(a.size);
const { default: BASIS } = await import(pathToFileURL(a.basis).href);
const basis = await BASIS();
basis.initializeBasis();
const enc = new basis.BasisEncoder();
try {
  enc.setCreateKTX2File(true);
  enc.setTexType(2); // cBASISTexTypeCubemapArray: 6 caras en orden +X, −X, +Y, −Y, +Z, −Z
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
    enc.setCompressionLevel(2);
  }
  for (let i = 0; i < 6; i++) {
    const px = readFileSync(join(a.faces, `face${i}.rgba`));
    if (px.length !== n * n * 4) throw new Error(`face${i}: tamaño ${px.length}, se esperaba ${n * n * 4}`);
    if (!enc.setSliceSourceImage(i, new Uint8Array(px), n, n, 0)) throw new Error(`face${i}: setSliceSourceImage falló`);
  }
  let cap = n * n * 4 * 6 * 2;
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
