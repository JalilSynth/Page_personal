/**
 * Ilustraciones de «Un cafecito riquito riquito»: escena de portada (taza vista desde arriba que se llena de leche), taza del resumen del pedido, marca y un
 * ícono por categoría del menú, todo dibujado por código. Propio, sin fotos. Colores en atributos (no en style) por la CSP.
 * La clase cr-steam la anima el CSS solo con transform/opacity y se apaga con prefers-reduced-motion.
 */
import type { Cat } from './cafecito-riquito';

const K = { roast: '#2a1810', brown: '#5a3522', caramel: '#c8772e', gold: '#f0b04a', terracotta: '#a63d22', cream: '#f7efe2', milk: '#fffaf2', foam: '#ead3b0', sage: '#4f6b4a', sageSoft: '#cfe0c8', blush: '#f4c9b4' };

/**
 * Portada, 640 × 520: taza vista desde arriba (un poco en ángulo) con espresso. Si el JS la anima, al bajar por la portada
 * la jarra vierte leche y termina en un corazón de latte art; SIN JS o con reduced-motion se ve el corazón terminado
 * (jarra y chorro apagados). Los elementos con data-pr los mueve src/scripts/cafecito-pour.ts solo con transform, opacity
 * y stroke-dashoffset. Decorativa.
 */
export function heroSvg(): string {
  const heart = 'M0 36C-50 6 -48 -36 -20 -36C-8 -36 0 -28 0 -20C0 -28 8 -36 20 -36C48 -36 50 6 0 36Z';
  return `<svg viewBox="0 0 640 520" role="presentation" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">` +
    `<defs><clipPath id="cr-coffee"><ellipse cx="300" cy="300" rx="158" ry="96"/></clipPath></defs>` +
    `<circle cx="320" cy="290" r="225" fill="${K.caramel}"/><circle cx="320" cy="290" r="175" fill="${K.gold}"/>` +
    `<g stroke="${K.roast}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">` +
    /* plato y taza (vista desde arriba) */
    `<ellipse cx="320" cy="320" rx="262" ry="150" fill="${K.terracotta}"/><ellipse cx="320" cy="316" rx="214" ry="118" fill="${K.blush}"/>` +
    `<path d="M476 270c46 -14 70 32 34 54c-12 8 -30 12 -46 10" fill="none" stroke-width="14"/><path d="M476 270c46 -14 70 32 34 54c-12 8 -30 12 -46 10" fill="none" stroke="${K.milk}" stroke-width="5"/>` +
    `<ellipse cx="300" cy="300" rx="190" ry="118" fill="${K.milk}"/>` +
    `<ellipse cx="300" cy="300" rx="164" ry="102" fill="${K.caramel}" stroke-width="4"/>` +
    `<ellipse cx="300" cy="300" rx="158" ry="96" fill="${K.brown}" stroke="none"/>` +
    /* leche y corazón: estado final por defecto */
    `<g clip-path="url(#cr-coffee)" stroke="none"><ellipse class="cr-pool" data-pr="pool" cx="300" cy="300" rx="148" ry="88" fill="${K.foam}"/></g>` +
    `<g transform="translate(300 300) scale(1.45 0.95)">` +
    `<path data-pr="heart-fill" d="${heart}" fill="${K.milk}" stroke="none"/>` +
    `<path data-pr="heart-line" d="${heart}" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="0" fill="none" stroke="${K.caramel}" stroke-width="3"/></g>` +
    /* chorro y jarra: apagados en el estado final */
    `<path data-pr="stream" d="M276 82C282 150 296 210 300 296" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="-1" fill="none" stroke="${K.milk}" stroke-width="12"/>` +
    `<g data-pr="jug" opacity="0"><g transform="translate(336 80) rotate(-28)"><path d="M-52 -30h70c6 0 10 4 10 10v62c0 12 -8 20 -20 20h-40c-12 0 -20 -8 -20 -20z" fill="${K.sage}"/><path d="M-52 -30l-14 -8l8 18" fill="${K.sage}"/><path d="M28 -14c24 0 24 38 0 38" fill="none"/></g></g>` +
    `</g>` +
    `<g fill="none" stroke="${K.cream}" stroke-width="6" stroke-linecap="round"><path class="cr-steam" d="M214 214q-14 -18 0 -34t0 -32" opacity="0.7"/><path class="cr-steam cr-d2" d="M388 212q-14 -18 0 -34t0 -32" opacity="0.7"/></g>` +
    `<g transform="translate(86 440) rotate(-24)"><ellipse rx="24" ry="16" fill="${K.brown}" stroke="${K.roast}" stroke-width="3"/><path d="M-19 0q10 -12 19 0t19 0" fill="none" stroke="${K.gold}" stroke-width="3" stroke-linecap="round"/></g>` +
    `<g transform="translate(566 120) rotate(28)"><ellipse rx="20" ry="13" fill="${K.brown}" stroke="${K.roast}" stroke-width="3"/><path d="M-15 0q8 -10 15 0t15 0" fill="none" stroke="${K.gold}" stroke-width="3" stroke-linecap="round"/></g>` +
    `</svg>`;
}

/** Taza del resumen del pedido, 120 × 110: el líquido (.cr-liquid) sube con scaleY desde abajo según el nivel. Decorativa. */
export function summaryCupSvg(): string {
  const body = 'M18 30h74v22c0 28 -16 46 -37 46s-37 -18 -37 -46z';
  return `<svg class="cup" viewBox="0 0 120 110" role="presentation" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">` +
    `<defs><clipPath id="cr-cup-in"><path d="${body}"/></clipPath></defs>` +
    `<path d="M92 40h6c14 0 14 26 0 26h-6" fill="none" stroke="${K.roast}" stroke-width="4" stroke-linecap="round"/>` +
    `<path d="${body}" fill="${K.milk}"/>` +
    `<g clip-path="url(#cr-cup-in)"><g class="cr-liquid"><rect x="10" y="30" width="100" height="72" fill="${K.caramel}"/><rect x="10" y="30" width="100" height="9" fill="${K.foam}"/></g></g>` +
    `<path d="${body}" fill="none" stroke="${K.roast}" stroke-width="4" stroke-linejoin="round"/>` +
    `<path d="M14 104h82" stroke="${K.roast}" stroke-width="4" stroke-linecap="round"/></svg>`;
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
