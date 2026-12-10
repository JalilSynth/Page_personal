/**
 * Lector KTX2 (Basis Universal) compartido por las texturas de la escena: el cielo
 * real (skymap.ts) y, después, las texturas de los planetas. Chunk aparte y perezoso.
 *
 * Reglas (Jalil, 2026-12-10): se carga solo al iniciar la escena 3D, después del LCP;
 * nunca con reduced-motion ni en el póster sin WebGL. Un solo worker para todo.
 *
 * Por qué no el KTX2Loader de three: importa ~47 clases y constantes de three que el
 * bundler sube al chunk 3D principal (+2.3 KB gz, y ese chunk está al tope de 140 KB).
 * Este lector solo usa `Texture` (ya está en el chunk) y el mismo transcodificador.
 *
 * El transcodificador es el de three r187 (Apache-2.0), en una ruta con versión para
 * servirlo con caché inmutable. Si se actualiza three, se cambia la carpeta.
 * La textura sale en NoColorSpace: el shader decodifica el sRGB (sRGBTransferEOTF).
 */
import { Texture, type WebGLRenderer } from 'three';
import type { GpuCaps } from '../lib/ktx2-format';
import type { Ktx2Reply, Ktx2Request } from './ktx2.worker';

export const TRANSCODER_PATH = '/vendor/basis-r187/';

/** Cubemap comprimido mínimo: lo que WebGLTextures.uploadCubeTexture lee (r187). */
class CompressedCube extends Texture {
  readonly isCompressedTexture = true;
  readonly isCubeTexture = true;
  constructor(faces: { width: number; height: number; mipmaps: { data: Uint8Array; width: number; height: number }[] }[], format: number) {
    super(faces as unknown as HTMLImageElement);
    this.format = format as Texture['format'];
    this.generateMipmaps = false;
    this.flipY = false;
    this.needsUpdate = true;
  }
}

let worker: Worker | null = null;
let users = 0;
let seq = 0;
const pending = new Map<number, (r: Ktx2Reply) => void>();

const capsOf = (r: WebGLRenderer): GpuCaps => {
  const has = (n: string) => r.extensions.has(n);
  return {
    astc: has('WEBGL_compressed_texture_astc'),
    bptc: has('EXT_texture_compression_bptc'),
    dxt: has('WEBGL_compressed_texture_s3tc'),
    etc2: has('WEBGL_compressed_texture_etc'),
    etc1: has('WEBGL_compressed_texture_etc1'),
  };
};

export interface Ktx2Reader {
  /** Carga un cubemap KTX2 (6 caras) ya transcodificado para esta GPU. */
  loadCube(url: string): Promise<Texture>;
  /** Suelta el lector; con el último usuario se cierra el worker. */
  release(): void;
}

export function useKtx2(renderer: WebGLRenderer): Ktx2Reader {
  if (!worker) {
    worker = new Worker(new URL('./ktx2.worker.ts', import.meta.url), { name: 'ktx2' });
    worker.onmessage = (e: MessageEvent<Ktx2Reply>) => {
      pending.get(e.data.id)?.(e.data);
      pending.delete(e.data.id);
    };
  }
  users++;
  const caps = capsOf(renderer);
  let released = false;
  return {
    loadCube(url) {
      const w = worker;
      if (!w) return Promise.reject(new Error('ktx2: lector cerrado'));
      const id = ++seq;
      const req: Ktx2Request = { id, url: new URL(url, location.href).href, base: new URL(TRANSCODER_PATH, location.href).href, caps };
      return new Promise<Texture>((resolve, reject) => {
        pending.set(id, (r) => {
          if (!r.ok) return reject(new Error(r.error));
          if (r.faces.length !== 6) return reject(new Error('ktx2: no es un cubemap'));
          resolve(new CompressedCube(r.faces.map((mipmaps) => ({ width: r.width, height: r.height, mipmaps })), r.engine));
        });
        w.postMessage(req);
      });
    },
    release() {
      if (released) return;
      released = true;
      if (--users === 0) {
        worker?.terminate();
        worker = null;
        pending.clear();
      }
    },
  };
}
