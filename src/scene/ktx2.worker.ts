/**
 * Worker clásico del lector KTX2 (ktx2.ts): baja el archivo (o recibe sus bytes), lo transcodifica con el
 * transcodificador de Basis Universal de three r187 y devuelve las caras y mipmaps.
 * Se sirve desde el propio sitio (CSP: worker-src cae en script-src 'self'); el WASM
 * necesita 'wasm-unsafe-eval'.
 */
import { pickFormat, type BasisKind, type GpuCaps } from '../lib/ktx2-format';

interface KTX2File {
  isValid(): boolean;
  getWidth(): number;
  getHeight(): number;
  getLevels(): number;
  getFaces(): number;
  isETC1S(): boolean;
  isUASTC(): boolean;
  getHasAlpha(): boolean;
  startTranscoding(): boolean;
  getImageLevelInfo(level: number, layer: number, face: number): { origWidth: number; origHeight: number };
  getImageTranscodedSizeInBytes(level: number, layer: number, face: number, format: number): number;
  transcodeImage(dst: Uint8Array, level: number, layer: number, face: number, format: number, alpha: number, cb: number, cs: number): number;
  close(): void;
  delete(): void;
}
interface BasisModule { wasmBinary?: ArrayBuffer; onRuntimeInitialized?: () => void; initializeBasis(): void; KTX2File: new (data: Uint8Array) => KTX2File }

/** url: archivo .ktx2; data: bytes ya bajados (p. ej. una textura dentro de un GLB). */
export interface Ktx2Request { id: number; url?: string; data?: ArrayBuffer; base: string; caps: GpuCaps }
export interface Ktx2Mip { data: Uint8Array; width: number; height: number }
export type Ktx2Reply =
  | { id: number; ok: true; width: number; height: number; engine: number; faces: Ktx2Mip[][] }
  | { id: number; ok: false; error: string };

declare function importScripts(...urls: string[]): void;
declare const BASIS: (m: Partial<BasisModule>) => void;
const ctx = self as unknown as { onmessage: ((e: MessageEvent<Ktx2Request>) => void) | null; postMessage(m: Ktx2Reply, t?: Transferable[]): void };

let mod: Promise<BasisModule> | null = null;
const init = (base: string) =>
  (mod ??= fetch(base + 'basis_transcoder.wasm')
    .then((r) => {
      if (!r.ok) throw new Error(`wasm ${r.status}`);
      return r.arrayBuffer();
    })
    .then(
      (wasmBinary) =>
        new Promise<BasisModule>((resolve) => {
          importScripts(base + 'basis_transcoder.js');
          const m: Partial<BasisModule> = { wasmBinary, onRuntimeInitialized: () => resolve(m as BasisModule) };
          BASIS(m);
        }),
    )
    .then((m) => {
      m.initializeBasis();
      return m;
    }));

async function transcode({ url, data, base, caps }: Ktx2Request) {
  const [m, buf] = await Promise.all([
    init(base),
    data ??
      fetch(url!).then((r) => {
        if (!r.ok) throw new Error(`${url}: ${r.status}`);
        return r.arrayBuffer();
      }),
  ]);
  const f = new m.KTX2File(new Uint8Array(buf));
  try {
    if (!f.isValid()) throw new Error('KTX2 inválido');
    const kind: BasisKind | null = f.isETC1S() ? 'etc1s' : f.isUASTC() ? 'uastc' : null;
    if (!kind) throw new Error('KTX2 sin Basis (ETC1S/UASTC)');
    const { transcoder, engine } = pickFormat(kind, caps, f.getHasAlpha());
    if (!f.startTranscoding()) throw new Error('startTranscoding falló');
    const faces: Ktx2Mip[][] = [];
    for (let face = 0; face < f.getFaces(); face++) {
      const mips: Ktx2Mip[] = [];
      for (let level = 0; level < f.getLevels(); level++) {
        const info = f.getImageLevelInfo(level, 0, face);
        const dst = new Uint8Array(f.getImageTranscodedSizeInBytes(level, 0, face, transcoder));
        if (!f.transcodeImage(dst, level, 0, face, transcoder, 0, -1, -1)) throw new Error('transcodeImage falló');
        mips.push({ data: dst, width: info.origWidth, height: info.origHeight });
      }
      faces.push(mips);
    }
    return { width: f.getWidth(), height: f.getHeight(), engine, faces };
  } finally {
    f.close();
    f.delete();
  }
}

ctx.onmessage = (e) => {
  const id = e.data.id;
  transcode(e.data).then(
    (r) => ctx.postMessage({ id, ok: true, ...r }, r.faces.flat().map((x) => x.data.buffer as ArrayBuffer)),
    (err: unknown) => ctx.postMessage({ id, ok: false, error: String(err) }),
  );
};
