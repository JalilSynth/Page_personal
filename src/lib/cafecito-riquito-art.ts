/**
 * Ilustraciones de «Un cafecito riquito riquito»: póster de la portada (estado final de la escena 3D), taza del resumen del pedido, marca y un
 * ícono por categoría del menú, todo dibujado por código. Propio, sin fotos. Colores en atributos (no en style) por la CSP.
 * La clase cr-steam la anima el CSS solo con transform/opacity y se apaga con prefers-reduced-motion.
 */
import type { Cat } from './cafecito-riquito';

const K = { roast: '#2a1810', brown: '#5a3522', caramel: '#c8772e', gold: '#f0b04a', terracotta: '#a63d22', cream: '#f7efe2', milk: '#fffaf2', foam: '#ead3b0', sage: '#4f6b4a', sageSoft: '#cfe0c8', blush: '#f4c9b4' };

/** Pseudoaleatorio con semilla (el póster sale idéntico en cada build). */
function seeded(seed: number): () => number {
  let x = seed;
  return () => { x = (x * 1664525 + 1013904223) % 4294967296; return x / 4294967296; };
}
const f1 = (n: number) => Math.round(n * 10) / 10;

/**
 * Cuernito de póster, centrado en (0, 0): media luna con los cuernos hacia abajo, siete lóbulos que se adelgazan
 * hacia las puntas, cresta tostada y surco dorado claro. Se dibuja de las puntas al centro (el del centro encima).
 */
function croissantSvg(): string {
  const n = 7, R = 66, out: string[] = [];
  const order = [0, 6, 1, 5, 2, 4, 3];
  for (const i of order) {
    const t = i / (n - 1), th = (t - 0.5) * 2 * 1.95;               // ángulo sobre el arco
    const x = R * Math.sin(th), y = -R * Math.cos(th) * 0.62;
    const k = Math.sin(Math.PI * (0.08 + 0.84 * t)) ** 1.15;        // grosor: cuernos delgados
    const rot = (Math.atan2(-Math.cos(th) * 0.62, Math.sin(th)) * 180) / Math.PI;
    const rx = 9 + 25 * k, ry = 10 + 19 * k; // rx: a lo ancho del cuerpo; ry: a lo largo del arco (se enciman)
    out.push(`<g transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(rot)})">` +
      `<ellipse rx="${f1(rx)}" ry="${f1(ry)}" fill="${K.caramel}"/>` +
      `<ellipse cx="${f1(-rx * 0.15)}" cy="${f1(ry * 0.1)}" rx="${f1(rx * 0.7)}" ry="${f1(ry * 0.6)}" fill="#9a4a17" stroke="none" opacity="0.6"/>` +
      `<path d="M${f1(-rx * 0.6)} ${f1(-ry * 0.55)}q${f1(rx * 0.6)} ${f1(-ry * 0.3)} ${f1(rx * 1.1)} ${f1(ry * 0.1)}" fill="none" stroke="${K.gold}" stroke-width="2.5" opacity="0.85"/></g>`);
  }
  return out.join('');
}

/**
 * Portada, 640 × 520: póster del estado final de la portada 3D (src/scene/cafecito-scene.ts): platón ovalado de
 * esmalte avena con hilo caramelo, la taza encima con el corazón de latte art espolvoreado de canela y un cuernito
 * recién horneado a un lado, con vapor. Es lo primero que se pinta (LCP) y el respaldo sin JS, con reduced-motion,
 * sin WebGL2 o en equipos muy modestos. Cuando el canvas 3D dibuja su primer cuadro, todo el grupo `data-cup` se
 * desvanece. Decorativa.
 */
export function heroSvg(): string {
  const heart = 'M0 36C-50 6 -48 -36 -20 -36C-8 -36 0 -28 0 -20C0 -28 8 -36 20 -36C48 -36 50 6 0 36Z';
  // granos de canela dentro del corazón (prueba de corazón implícito, sin clipPath: rasteriza más barato)
  const rnd = seeded(2610);
  let dust = '', n = 0;
  while (n < 120) {
    const x = (rnd() - 0.5) * 92, y = rnd() * 70 - 34;
    const u = x / 46, v = -(y - 6) / 38, q = u * u + v * v - 1;
    if (q * q * q - u * u * v * v * v > -0.02) continue;
    dust += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(0.7 + rnd() * 1.1)}"/>`;
    n++;
  }
  return `<svg viewBox="0 0 640 520" role="presentation" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">` +
    `<g data-cup="">` +
    `<g stroke="${K.roast}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">` +
    /* platón ovalado: canto, ala con hilo caramelo y fondo */
    `<ellipse cx="320" cy="312" rx="300" ry="168" fill="#d9c6a6"/>` +
    `<ellipse cx="320" cy="304" rx="296" ry="162" fill="#efe4d0"/>` +
    `<ellipse cx="320" cy="306" rx="270" ry="144" fill="none" stroke="${K.caramel}" stroke-width="3"/>` +
    `<ellipse cx="320" cy="310" rx="236" ry="122" fill="#e7d9c0" stroke="#d2bd99" stroke-width="3"/>` +
    /* taza directo en el platón: cuerpo terracota, asa, labio crema y café */
    `<g transform="translate(420 262) scale(0.62)">` +
    `<ellipse cx="0" cy="40" rx="184" ry="128" fill="${K.terracotta}"/>` +
    `<path d="M176 -30c46 -14 70 32 34 54c-12 8 -30 12 -46 10" fill="none" stroke-width="14"/><path d="M176 -30c46 -14 70 32 34 54c-12 8 -30 12 -46 10" fill="none" stroke="${K.terracotta}" stroke-width="5"/>` +
    `<ellipse cx="0" cy="0" rx="190" ry="118" fill="${K.milk}"/>` +
    `<ellipse cx="0" cy="0" rx="164" ry="102" fill="${K.caramel}" stroke-width="4"/>` +
    `<ellipse cx="0" cy="0" rx="158" ry="96" fill="${K.brown}" stroke="none"/>` +
    `<ellipse cx="0" cy="0" rx="148" ry="88" fill="${K.foam}" stroke="none" opacity="0.35"/>` +
    /* corazón terminado, espolvoreado de canela */
    `<g transform="scale(2.05 1.3)">` +
    `<path d="${heart}" fill="${K.milk}" stroke="none"/>` +
    `<g data-dust="" fill="#8b4a2b" stroke="none"><path d="${heart}" opacity="0.14"/><g opacity="0.75">${dust}</g></g>` +
    `<path d="${heart}" fill="none" stroke="${K.caramel}" stroke-width="3"/></g></g>` +
    /* cuernito recién horneado */
    `<g transform="translate(176 326) scale(1.2)" stroke-width="3">${croissantSvg()}</g>` +
    `</g>` +
    `<g fill="none" stroke="${K.cream}" stroke-width="6" stroke-linecap="round"><path class="cr-steam" d="M384 186q-14 -18 0 -34t0 -32" opacity="0.7"/><path class="cr-steam cr-d2" d="M456 184q-14 -18 0 -34t0 -32" opacity="0.7"/>` +
    `<path class="cr-steam cr-d2" d="M176 250q-10 -13 0 -25t0 -24" stroke-width="5" opacity="0.45"/></g>` +
    `</g>` +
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
