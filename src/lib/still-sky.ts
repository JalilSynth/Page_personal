/**
 * Equirectangular del cielo fijo (still-eq-*.webp) decodificado una sola vez por página.
 * Lo comparten el póster calculado (src/scripts/hero-poster.ts) y la vista fija de la escena
 * (src/scene/skymap.ts): con movimiento reducido en escritorio son 4096×2048 px, ~32 MB decodificados,
 * y antes se decodificaban dos veces. Opciones iguales a las de la escena: sin premultiplicar ni
 * convertir color (la subida a WebGL es directa). Nadie debe cerrar (`close()`) el bitmap.
 */
export const STILL_SKY_BASE = '/sky/v1/';

export const stillSkyUrl = (small: boolean) => `${STILL_SKY_BASE}still-eq-${small ? 2048 : 4096}.webp`;

const cache = new Map<string, Promise<ImageBitmap>>();

export function stillSkyBitmap(url: string): Promise<ImageBitmap> {
  let p = cache.get(url);
  if (!p) {
    // fetch + createImageBitmap: se decodifica fuera del hilo principal
    p = fetch(url)
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(`sky: ${r.status}`))))
      .then((b) => createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }));
    // si falla, el siguiente intento vuelve a pedirlo
    p.catch(() => cache.delete(url));
    cache.set(url, p);
  }
  return p;
}
