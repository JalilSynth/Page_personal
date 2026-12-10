import { describe, expect, it } from 'vitest';
import { SKY_2K_MIN_PX, skyFiles, wants2k } from './skymap';

describe('resolución del cubemap del cielo', () => {
  it('2K solo con pantalla grande (ancho CSS × DPR, DPR topado en 2) y sin Save-Data', () => {
    expect(SKY_2K_MIN_PX).toBe(1280);
    expect(wants2k(false, 1280, 1, false)).toBe(true);
    expect(wants2k(false, 1279, 1, false)).toBe(false);
    expect(wants2k(false, 800, 2, false)).toBe(true); // 1600 px físicos
    expect(wants2k(false, 600, 3, false)).toBe(false); // DPR topado: 1200
    expect(wants2k(false, 1920, 1, true)).toBe(false); // Save-Data
    expect(wants2k(true, 1920, 2, false)).toBe(false); // pantalla chica: siempre 1K
  });

  it('archivos: 6 caras de 2K o un cubo de 1K; la vista fija no cambia', () => {
    expect(skyFiles(false, false, true)).toEqual([0, 1, 2, 3, 4, 5].map((i) => `sky-2k-${i}.ktx2`));
    expect(skyFiles(false, false, false)).toEqual(['sky-1k.ktx2']);
    expect(skyFiles(false, true, false)).toEqual(['sky-1k.ktx2']);
    expect(skyFiles(true, false, false)).toEqual(['still-eq-4096.webp']);
    expect(skyFiles(true, true)).toEqual(['still-eq-2048.webp']);
  });
});
