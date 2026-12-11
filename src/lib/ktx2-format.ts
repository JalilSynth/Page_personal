/**
 * Formato de destino al transcodificar un KTX2 (Basis Universal) según lo que soporta
 * la GPU. Orden del KTX2Loader de three r187 (FORMAT_OPTIONS), sin PVRTC ni HDR, con un
 * cambio: para ETC1S, BC1 va antes que BC7. ETC1S ya limita la calidad, y BC1 ocupa la
 * mitad (4 bits/texel): el cubo de 2K pasa de ~33 MB a ~17 MB de GPU. Sin three.js: los números son las constantes de
 * three (`constants.js`) y del transcodificador (`TranscoderFormat`); la prueba los compara.
 */

export type BasisKind = 'etc1s' | 'uastc';

export interface GpuCaps {
  astc: boolean;
  bptc: boolean;
  dxt: boolean;
  etc2: boolean;
  etc1: boolean;
}

/** Formatos de three (constants.js, r187). */
export const ENGINE = {
  RGBAFormat: 1023,
  RGBA_ASTC_4x4_Format: 37808,
  RGBA_BPTC_Format: 36492,
  RGBA_S3TC_DXT1_Format: 33777,
  RGBA_S3TC_DXT5_Format: 33779,
  RGB_ETC2_Format: 37492,
  RGBA_ETC2_EAC_Format: 37496,
  RGB_ETC1_Format: 36196,
} as const;

/** Formatos del transcodificador de Basis Universal. */
export const TRANSCODER = { ETC1: 0, ETC2: 1, BC1: 2, BC3: 3, BC7_M5: 7, ASTC_4x4: 10, RGBA32: 13 } as const;

// t/e: [sin alfa, con alfa]. UASTC siempre usa la variante con alfa (como hasta ahora); ETC1S, según el archivo.
interface Option { cap: keyof GpuCaps | null; etc1s: number; uastc: number; t: [number, number]; e: [number, number]; noAlpha?: true }

// Prioridad: menor es mejor; Infinity = no se usa para ese tipo.
const OPTIONS: Option[] = [
  { cap: 'astc', etc1s: Infinity, uastc: 1, t: [TRANSCODER.ASTC_4x4, TRANSCODER.ASTC_4x4], e: [ENGINE.RGBA_ASTC_4x4_Format, ENGINE.RGBA_ASTC_4x4_Format] },
  { cap: 'bptc', etc1s: 4, uastc: 2, t: [TRANSCODER.BC7_M5, TRANSCODER.BC7_M5], e: [ENGINE.RGBA_BPTC_Format, ENGINE.RGBA_BPTC_Format] },
  { cap: 'dxt', etc1s: 3, uastc: 5, t: [TRANSCODER.BC1, TRANSCODER.BC3], e: [ENGINE.RGBA_S3TC_DXT1_Format, ENGINE.RGBA_S3TC_DXT5_Format] },
  { cap: 'etc2', etc1s: 1, uastc: 3, t: [TRANSCODER.ETC1, TRANSCODER.ETC2], e: [ENGINE.RGB_ETC2_Format, ENGINE.RGBA_ETC2_EAC_Format] },
  { cap: 'etc1', etc1s: 2, uastc: 4, t: [TRANSCODER.ETC1, TRANSCODER.ETC1], e: [ENGINE.RGB_ETC1_Format, ENGINE.RGB_ETC1_Format], noAlpha: true },
  { cap: null, etc1s: 100, uastc: 100, t: [TRANSCODER.RGBA32, TRANSCODER.RGBA32], e: [ENGINE.RGBAFormat, ENGINE.RGBAFormat] },
];

/** alpha: el KTX2 trae canal alfa (ETC1S con dos rebanadas): ETC2 RGBA, BC3 o BC7; nunca ETC1 ni BC1. */
export function pickFormat(kind: BasisKind, caps: GpuCaps, alpha = false): { transcoder: number; engine: number } {
  const i = kind === 'uastc' || alpha ? 1 : 0;
  const best = OPTIONS.filter((o) => (o.cap === null || caps[o.cap]) && Number.isFinite(o[kind]) && !(alpha && o.noAlpha)).sort((a, b) => a[kind] - b[kind])[0]!;
  return { transcoder: best.t[i]!, engine: best.e[i]! };
}
