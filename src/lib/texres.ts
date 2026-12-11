/**
 * Resolución de las texturas de la escena (cielo y planetas): misma regla para todo.
 * Decisión de Jalil (2026-12-10): 2K solo en pantallas grandes que lo aprovechan y sin Save-Data.
 */

/**
 * Ancho mínimo del canvas en píxeles físicos (ancho CSS × DPR, con el DPR topado en 2 como el
 * renderer) para pedir texturas de 2K. Con el FOV vertical de 38° y pantalla 16:10, el cielo abarca
 * ~58° de ancho: a 1280 px físicos son ~22 px por grado; una cara de 1K da 11.4 (se ampliaría ×2) y
 * la de 2K da 22.8 (~1:1). Por debajo, el 1K basta.
 */
export const SKY_2K_MIN_PX = 1280;

/** 2K solo en pantallas grandes que lo aprovechan y sin Save-Data; si no, 1K. */
export const wants2k = (small: boolean, cssWidth: number, dpr: number, saveData: boolean): boolean =>
  !small && !saveData && cssWidth * Math.min(dpr, 2) >= SKY_2K_MIN_PX;

/** Save-Data del navegador (Network Information API; false si no existe). */
export const saveData = (): boolean =>
  (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
