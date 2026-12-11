/**
 * Codificación KTX2 (Basis Universal) compartida por los bakes: el cielo (scripts/sky/encode.mjs)
 * y los modelos (tools/gltf/pack.mjs). Usa el encoder WASM de la devDependency `ktx2-encoder`
 * 0.6.0 (MIT; Basis Universal, Apache-2.0). Solo herramientas de build: no entra al sitio.
 */
import { fileURLToPath, pathToFileURL } from 'node:url';

const DEFAULT_BASIS = fileURLToPath(new URL('../../node_modules/ktx2-encoder/dist/basis/basis_encoder.js', import.meta.url));

let modP = null;
const basisModule = (path = DEFAULT_BASIS) =>
  (modP ??= import(pathToFileURL(path).href).then(async ({ default: BASIS }) => {
    const b = await BASIS();
    b.initializeBasis();
    return b;
  }));

/**
 * @param {object} o
 * @param {Uint8Array[]} o.slices  RGBA de 8 bits, fila 0 arriba; 1 (2D) o 6 (cubemap +X…−Z)
 * @param {number} o.width
 * @param {number} o.height
 * @param {'etc1s'|'uastc'} [o.mode]
 * @param {number} [o.quality]  ETC1S: 1–255; UASTC: 0–100 (escala del RDO)
 * @param {boolean} [o.srgb]    color (true) o datos lineales como normales (false)
 * @param {boolean} [o.normalMap] renormaliza los mipmaps y desactiva la métrica perceptual
 * @param {string} [o.basis]    otra copia de basis_encoder.js
 * @returns {Promise<Uint8Array>}
 */
export async function encodeKtx2({ slices, width, height, mode = 'etc1s', quality = 200, srgb = true, normalMap = false, basis }) {
  const b = await basisModule(basis);
  const enc = new b.BasisEncoder();
  try {
    enc.setCreateKTX2File(true);
    // 2: cBASISTexTypeCubemapArray (6 caras en orden +X, −X, +Y, −Y, +Z, −Z); 0: 2D.
    enc.setTexType(slices.length === 6 ? 2 : 0);
    enc.setUASTC(mode === 'uastc');
    enc.setMipGen(true);
    enc.setYFlip(false);
    (enc.setKTX2AndBasisSRGBTransferFunc ?? enc.setKTX2SRGBTransferFunc).call(enc, srgb);
    enc.setPerceptual(srgb && !normalMap);
    if (normalMap) {
      enc.setMipSRGB(false);
      enc.setMipRenormalize(true);
    }
    if (mode === 'uastc') {
      enc.setKTX2UASTCSupercompression(true); // Zstandard
      enc.setRDOUASTC(true);
      enc.setRDOUASTCQualityScalar(quality / 100);
    } else {
      if (normalMap) enc.setNormalMapPreset();
      enc.setQualityLevel(quality);
      (enc.setETC1SCompressionLevel ?? enc.setCompressionLevel).call(enc, 2);
    }
    slices.forEach((px, i) => {
      if (px.length !== width * height * 4) throw new Error(`slice ${i}: tamaño ${px.length}, se esperaba ${width * height * 4}`);
      if (!enc.setSliceSourceImage(i, px, width, height, 0)) throw new Error(`slice ${i}: setSliceSourceImage falló`);
    });
    let cap = width * height * 4 * slices.length * 2;
    for (let k = 0; k < 2; k++, cap *= 2) {
      const buf = new Uint8Array(cap);
      const len = enc.encode(buf);
      if (len) return buf.slice(0, len);
    }
    throw new Error('encode() devolvió 0');
  } finally {
    enc.delete();
  }
}
