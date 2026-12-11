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

/** Textura 2D comprimida mínima: lo que WebGLTextures lee de una CompressedTexture (r187). */
class Compressed2D extends Texture {
  readonly isCompressedTexture = true;
  constructor(width: number, height: number, mipmaps: { data: Uint8Array; width: number; height: number }[], format: number) {
    super();
    this.image = { width, height } as unknown as HTMLImageElement;
    this.mipmaps = mipmaps as unknown as Texture['mipmaps'];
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
  /**
   * Carga un cubemap ya transcodificado para esta GPU: un KTX2 de 6 caras, o 6 KTX2 2D
   * (+X, −X, +Y, −Y, +Z, −Z; el encoder WASM no pasa de 12.6 Mpix por archivo).
   */
  loadCube(urls: string[]): Promise<Texture>;
  /** Textura 2D desde una URL o desde los bytes de un KTX2 (los de un GLB, por ejemplo). */
  load2D(src: string | ArrayBuffer): Promise<Texture>;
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
  const one = (src: { url: string } | { data: ArrayBuffer }) =>
    new Promise<Extract<Ktx2Reply, { ok: true }>>((resolve, reject) => {
      const w = worker;
      if (!w) return reject(new Error('ktx2: lector cerrado'));
      const id = ++seq;
      pending.set(id, (r) => (r.ok ? resolve(r) : reject(new Error(r.error))));
      const base = new URL(TRANSCODER_PATH, location.href).href;
      const req: Ktx2Request = 'url' in src ? { id, url: new URL(src.url, location.href).href, base, caps } : { id, data: src.data, base, caps };
      w.postMessage(req, 'data' in src ? [src.data] : []);
    });
  return {
    loadCube(urls) {
      return Promise.all(urls.map((url) => one({ url }))).then((rs) => {
        const faces = rs.flatMap((r) => r.faces);
        const r0 = rs[0]!;
        if (faces.length !== 6 || rs.some((r) => r.engine !== r0.engine || r.width !== r0.width)) throw new Error('ktx2: no es un cubemap');
        return new CompressedCube(faces.map((mipmaps) => ({ width: r0.width, height: r0.height, mipmaps })), r0.engine);
      });
    },
    load2D(src) {
      return one(typeof src === 'string' ? { url: src } : { data: src }).then((r) => {
        if (r.faces.length !== 1) throw new Error('ktx2: no es una textura 2D');
        return new Compressed2D(r.width, r.height, r.faces[0]!, r.engine);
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
