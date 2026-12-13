/**
 * Capturas renderizadas y modelos 3D de los sitios de muestra (tools/blender/muestras3d.py → muestras-assets.mjs).
 * Regla: la imagen de cada producto u obra (tarjeta, ficha, portada) es la captura de su modelo, nunca un dibujo
 * de relleno. Las capturas tienen fondo transparente: el color lo pone la tarjeta.
 */
/** Anchos de cada muestra (los que genera muestras-assets.mjs --widths). */
export const SHOT_WIDTHS: Record<string, readonly number[]> = {
  'grupo-basalto': [600, 1200],
  'cafecito-menu': [400, 800],
  'clinica-alba': [520, 1040],
};
const widths = (sample: string) => SHOT_WIDTHS[sample] ?? [600, 1200];

export const shotSrc = (sample: string, slug: string, w?: number) => `/samples/${sample}/v1/${slug}-${w ?? widths(sample)[0]}.webp`;
export const shotSrcset = (sample: string, slug: string) => widths(sample).map((w) => `${shotSrc(sample, slug, w)} ${w}w`).join(', ');
/** Ruta del modelo sin extensión (el visor pide .glb, -c.webp, -n.webp y -r.webp). */
export const modelSrc = (sample: string, slug: string) => `/models/${sample}/v1/${slug}`;
