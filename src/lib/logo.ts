/**
 * Logo de Mr. Jalil: el gato de Schrödinger, mitad crema y mitad carbón (elegido por Jalil el 2026-12-29).
 * Es la única copia del trazo: la usan el encabezado (Logo.astro) y las tarjetas para redes (og-render.ts).
 * public/favicon.svg y los íconos PNG salen del mismo trazo (scripts/iconos.mjs). Nunca en espejo:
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

/** Logo suelto sobre una placa oscura redondeada: pestaña del navegador e íconos. */
export const iconSvg = (radius = 18): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="7 7 86 86"><rect x="7" y="7" width="86" height="86" rx="${radius}" fill="${LOGO.ink}"/>${logoShapes('k')}</svg>`;
