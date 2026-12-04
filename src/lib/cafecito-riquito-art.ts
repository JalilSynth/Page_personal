/**
 * Ilustraciones de «Un cafecito riquito riquito»: escena de portada (taza humeante, granos y una concha), marca y un
 * ícono por categoría del menú, todo dibujado por código. Propio, sin fotos. Colores en atributos (no en style) por la CSP.
 * (Los granos llevan el transform en un <g> exterior para que la animación CSS no lo pise.) Las clases cr-steam / cr-float / cr-blink las anima el CSS solo con transform/opacity y se apagan con prefers-reduced-motion.
 */
import type { Cat } from './cafecito-riquito';

const K = { roast: '#2a1810', brown: '#5a3522', caramel: '#c8772e', gold: '#f0b04a', terracotta: '#a63d22', cream: '#f7efe2', milk: '#fffaf2', foam: '#ead3b0', sage: '#4f6b4a', sageSoft: '#cfe0c8', blush: '#f4c9b4' };

const bean = (x: number, y: number, r: number, rot: number, cls = '') =>
  `<g transform="translate(${x} ${y}) rotate(${rot})"><g class="${cls}"><ellipse rx="${r}" ry="${r * 0.68}" fill="${K.brown}" stroke="${K.roast}" stroke-width="3"/><path d="M${-r * 0.8} 0q${r * 0.4} ${-r * 0.5} ${r * 0.8} 0t${r * 0.8} 0" fill="none" stroke="${K.gold}" stroke-width="3" stroke-linecap="round"/></g></g>`;

/** Portada, 640 × 520: taza con vapor sobre un sol de caramelo, granos que flotan y una concha (decorativa). */
export function heroSvg(): string {
  return `<svg viewBox="0 0 640 520" role="presentation" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">` +
    `<circle cx="330" cy="250" r="215" fill="${K.caramel}"/><circle cx="330" cy="250" r="165" fill="${K.gold}"/>` +
    `<g fill="none" stroke="${K.cream}" stroke-width="7" stroke-linecap="round">` +
    `<path class="cr-steam" d="M280 170q-26 -30 0 -58t0 -56"/><path class="cr-steam cr-d2" d="M335 160q-26 -30 0 -62t0 -64"/><path class="cr-steam cr-d3" d="M390 170q-26 -30 0 -58t0 -56"/></g>` +
    `<g stroke="${K.roast}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">` +
    /* plato */
    `<ellipse cx="330" cy="418" rx="190" ry="36" fill="${K.terracotta}"/><ellipse cx="330" cy="408" rx="150" ry="24" fill="${K.blush}"/>` +
    /* taza */
    `<path d="M215 245h230v70c0 62 -50 105 -115 105s-115 -43 -115 -105z" fill="${K.milk}"/>` +
    `<path d="M445 268h28c32 0 38 56 4 68c-12 4 -24 6 -36 6" fill="none"/>` +
    `<path d="M216 300h228" fill="none" stroke="${K.terracotta}" stroke-width="22" stroke-linecap="butt"/>` +
    `<path d="M215 245h230v70c0 62 -50 105 -115 105s-115 -43 -115 -105z" fill="none"/>` +
    `<ellipse cx="330" cy="246" rx="115" ry="22" fill="${K.brown}"/><ellipse cx="330" cy="248" rx="82" ry="12" fill="${K.caramel}" stroke="none"/>` +
    `<path d="M300 250q18 -9 30 0t30 0" fill="none" stroke="${K.foam}" stroke-width="4"/>` +
    `<g class="cr-blink"><circle cx="292" cy="360" r="7" fill="${K.roast}" stroke="none"/><circle cx="368" cy="360" r="7" fill="${K.roast}" stroke="none"/></g>` +
    `<path d="M314 372q16 14 32 0" fill="none" stroke-width="5"/>` +
    `<ellipse cx="270" cy="378" rx="13" ry="8" fill="${K.blush}" stroke="none"/><ellipse cx="390" cy="378" rx="13" ry="8" fill="${K.blush}" stroke="none"/>` +
    /* concha */
    `<g transform="translate(135 392)"><path d="M-62 0a62 46 0 0 1 124 0z" fill="${K.foam}"/><path d="M-62 0h124" fill="none"/>` +
    `<path d="M-30 -4q-4 -26 -2 -38M0 -4v-44M30 -4q4 -26 2 -38" fill="none" stroke-width="4"/></g>` +
    `</g>` +
    bean(95, 150, 24, -25, 'cr-float') + bean(545, 120, 20, 30, 'cr-float cr-d2') + bean(560, 330, 26, 15, 'cr-float cr-d3') + bean(75, 285, 18, 50, 'cr-float cr-d4') +
    `<path class="cr-float cr-d2" fill="${K.cream}" d="M520 220l5 14l14 5l-14 5l-5 14l-5 -14l-14 -5l14 -5z"/>` +
    `<path class="cr-float cr-d3" fill="${K.cream}" d="M130 80l4 11l11 4l-11 4l-4 11l-4 -11l-11 -4l11 -4z"/>` +
    `</svg>`;
}

/** Marca, 48 × 48: taza con vapor dentro de un círculo. */
export function brandSvg(): string {
  return `<svg viewBox="0 0 48 48" role="presentation" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">` +
    `<circle cx="24" cy="24" r="22" fill="${K.caramel}" stroke="${K.roast}" stroke-width="3"/>` +
    `<g stroke="${K.roast}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">` +
    `<path d="M12 22h20v6c0 6 -4 10 -10 10s-10 -4 -10 -10z" fill="${K.milk}"/><path d="M32 24h2c4 0 4 7 0 7h-2" fill="none"/>` +
    `<path d="M17 18q-3 -3 0 -6M23 18q-3 -3 0 -6M29 18q-3 -3 0 -6" fill="none" stroke="${K.milk}"/></g></svg>`;
}

/** Ícono de categoría, 64 × 64. */
export function catIcon(cat: Cat): string {
  const head = `<svg viewBox="0 0 64 64" role="presentation" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><g stroke="${K.roast}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">`;
  const tail = `</g></svg>`;
  switch (cat) {
    case 'cafe':
      return head + `<path d="M12 26h34v10c0 10 -7 16 -17 16s-17 -6 -17 -16z" fill="${K.milk}"/><path d="M46 29h4c7 0 7 12 0 12h-4" fill="none"/><path d="M12 36h34" stroke="${K.terracotta}" stroke-width="7" stroke-linecap="butt"/>` +
        `<ellipse cx="29" cy="26" rx="17" ry="4" fill="${K.brown}"/><path d="M21 18q-4 -4 0 -9M29 18q-4 -4 0 -9M37 18q-4 -4 0 -9" fill="none"/>` + tail;
    case 'metodos':
      return head + `<path d="M14 10h36l-9 18H23z" fill="${K.foam}"/><path d="M20 28h24v4H20z" fill="${K.terracotta}"/><path d="M18 34h28l-3 20H21z" fill="${K.sageSoft}"/>` +
        `<path d="M20 44h24" fill="none"/><path d="M32 32v4" fill="none" stroke="${K.brown}" stroke-width="4"/>` + tail;
    case 'sin-cafe':
      return head + `<path d="M12 22h30v14c0 10 -6 16 -15 16s-15 -6 -15 -16z" fill="${K.sageSoft}"/><path d="M42 26h3c6 0 6 11 0 11h-3" fill="none"/>` +
        `<path d="M27 22V8M27 12l8 -4M27 17l-8 -4" fill="none" stroke="${K.sage}" stroke-width="3.5"/><path d="M35 8c4 0 6 3 6 6c-4 0 -6 -3 -6 -6zM19 13c-4 0 -6 -3 -6 -6c4 0 6 3 6 6z" fill="${K.sage}" stroke-width="2.5"/>` + tail;
    case 'panaderia':
      return head + `<path d="M8 46c0 -14 10 -24 24 -24s24 10 24 24z" fill="${K.gold}"/><path d="M8 46h48" fill="none"/>` +
        `<path d="M20 44c-1 -8 1 -14 4 -18M32 44v-22M44 44c1 -8 -1 -14 -4 -18" fill="none" stroke-width="3"/><circle cx="48" cy="14" r="3" fill="${K.terracotta}" stroke-width="2.5"/>` + tail;
  }
}
