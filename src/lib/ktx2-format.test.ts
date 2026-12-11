import * as THREE from 'three';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { describe, expect, it } from 'vitest';
import { ENGINE, TRANSCODER, pickFormat, type GpuCaps } from './ktx2-format';

const none: GpuCaps = { astc: false, bptc: false, dxt: false, etc2: false, etc1: false };

describe('formato de destino KTX2', () => {
  it('las constantes son las de three r187', () => {
    for (const [k, v] of Object.entries(ENGINE)) expect((THREE as unknown as Record<string, number>)[k]).toBe(v);
    const tf = (KTX2Loader as unknown as { TranscoderFormat: Record<string, number> }).TranscoderFormat;
    for (const [k, v] of Object.entries(TRANSCODER)) expect(tf[k]).toBe(v);
  });

  it('ETC1S: ETC2 en móvil, BC1 en escritorio (mitad de memoria que BC7), BC7 sin BC1, nunca ASTC', () => {
    expect(pickFormat('etc1s', { ...none, etc2: true, astc: true })).toEqual({ transcoder: TRANSCODER.ETC1, engine: ENGINE.RGB_ETC2_Format });
    expect(pickFormat('etc1s', { ...none, bptc: true, dxt: true })).toEqual({ transcoder: TRANSCODER.BC1, engine: ENGINE.RGBA_S3TC_DXT1_Format });
    expect(pickFormat('etc1s', { ...none, bptc: true })).toEqual({ transcoder: TRANSCODER.BC7_M5, engine: ENGINE.RGBA_BPTC_Format });
    expect(pickFormat('etc1s', { ...none, astc: true })).toEqual({ transcoder: TRANSCODER.RGBA32, engine: ENGINE.RGBAFormat });
  });

  it('ETC1S con alfa: ETC2 RGBA en móvil, BC3 en escritorio, nunca ETC1 ni BC1', () => {
    expect(pickFormat('etc1s', { ...none, etc2: true, etc1: true }, true)).toEqual({ transcoder: TRANSCODER.ETC2, engine: ENGINE.RGBA_ETC2_EAC_Format });
    expect(pickFormat('etc1s', { ...none, bptc: true, dxt: true }, true)).toEqual({ transcoder: TRANSCODER.BC3, engine: ENGINE.RGBA_S3TC_DXT5_Format });
    expect(pickFormat('etc1s', { ...none, bptc: true }, true)).toEqual({ transcoder: TRANSCODER.BC7_M5, engine: ENGINE.RGBA_BPTC_Format });
    expect(pickFormat('etc1s', { ...none, etc1: true }, true)).toEqual({ transcoder: TRANSCODER.RGBA32, engine: ENGINE.RGBAFormat });
  });

  it('UASTC: ASTC primero, luego BC7, ETC2, ETC1, BC3', () => {
    expect(pickFormat('uastc', { astc: true, bptc: true, dxt: true, etc2: true, etc1: true }).engine).toBe(ENGINE.RGBA_ASTC_4x4_Format);
    expect(pickFormat('uastc', { ...none, bptc: true, etc2: true }).engine).toBe(ENGINE.RGBA_BPTC_Format);
    expect(pickFormat('uastc', { ...none, etc2: true, dxt: true }).engine).toBe(ENGINE.RGBA_ETC2_EAC_Format);
    expect(pickFormat('uastc', { ...none, dxt: true }).transcoder).toBe(TRANSCODER.BC3);
  });

  it('sin compresión en la GPU: RGBA sin comprimir', () => {
    expect(pickFormat('etc1s', none)).toEqual({ transcoder: TRANSCODER.RGBA32, engine: ENGINE.RGBAFormat });
    expect(pickFormat('uastc', none)).toEqual({ transcoder: TRANSCODER.RGBA32, engine: ENGINE.RGBAFormat });
  });
});
