/**
 * Logo de Mr. Jalil: el gato de Schrödinger, mitad crema y mitad carbón (elegido por Jalil el 2026-12-29).
 * Es la única copia del trazo: la usan el encabezado (Logo.astro) y las tarjetas para redes (og-render.ts).
 * public/favicon.svg y los demás íconos salen del mismo trazo (scripts/iconos.mjs). Nunca en espejo:
 * el círculo va del lado crema (izquierda) y la equis del lado carbón (derecha), también en árabe.
 */
export const LOGO = { cream: '#fff1d6', coal: '#333c4d', ink: '#070b12' } as const;
/** Recorte justo a la cabeza, en las unidades del dibujo original (0 a 100). */
export const LOGO_BOX = { x: 17, y: 18, w: 66, h: 66 } as const;
const HEAD = 'M18 22Q19 18 23 21L38 34H62L77 21Q81 18 82 22V56C82 74 69 83 50 83C31 83 18 74 18 56Z';

/** Contenido del <svg>. `id`: el del recorte, único por documento. */
export const logoShapes = (id: string): string =>
  `<clipPath id="${id}"><path d="${HEAD}"/></clipPath>` +
  `<g clip-path="url(#${id})"><path fill="${LOGO.cream}" d="M0 0h50.2v100H0z"/><path fill="${LOGO.coal}" d="M50 0h50v100H50z"/></g>` +
  `<circle cx="35" cy="55" r="6.5" fill="${LOGO.ink}"/>` +
  `<path d="M60 50l10 10m0-10L60 60" fill="none" stroke="${LOGO.cream}" stroke-width="5" stroke-linecap="round"/>`;

const { x, y, w, h } = LOGO_BOX;
export const logoViewBox = `${x} ${y} ${w} ${h}`;

/**
 * Pestaña del navegador: solo el gato, sin fondo (pedido por Jalil el 2026-12-30). Cada mitad lleva una orilla fina del
 * color de la otra: así el lado carbón se ve en una pestaña oscura y el crema en una clara.
 */
export const tabSvg = (): string => {
  const mitad = (id: string, d: string, color: string) =>
    `<clipPath id="${id}"><path d="${d}"/></clipPath><path clip-path="url(#${id})" d="${HEAD}" fill="none" stroke="${color}" stroke-width="8" stroke-linejoin="round"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x - 4} ${y - 4} ${w + 8} ${h + 8}">${mitad('i', 'M0 0h50v110H0z', LOGO.coal)}${mitad('d', 'M50 0h50v110H50z', LOGO.cream)}${logoShapes('k')}</svg>`;
};
/** Ícono de inicio de iOS: ahí lo transparente se vuelve negro, así que lleva fondo de la marca. iOS redondea solo. */
export const homeSvg = (): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="3 4 94 94"><path fill="#7fd0f7" d="M3 4h94v94H3z"/>${logoShapes('k')}</svg>`;
