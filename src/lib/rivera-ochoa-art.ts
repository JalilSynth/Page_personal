/**
 * Ilustraciones de «Rivera & Ochoa»: portada de columnas en línea fina, íconos de áreas y monogramas del equipo,
 * todo dibujado por código (propio, sin fotos de personas ni de terceros). Colores en atributos, no en style,
 * para respetar la CSP. Los ids llevan prefijo para no chocar entre piezas de la misma página.
 */
import type { IconKey, Person } from './rivera-ochoa';

const K = { navy: '#14233f', navy2: '#1d3358', ivory: '#f6f1e4', line: '#c9b98a', bronze: '#7a5a22' };

/** Portada, 1600 × 700: pórtico clásico en línea fina sobre azul marino (decorativa). */
export function heroSvg(): string {
  let cols = '';
  for (let i = 0; i < 7; i++) {
    const x = 760 + i * 120;
    cols += `<g><path d="M${x - 22} 250h44M${x - 18} 262h36M${x - 14} 262V560M${x + 14} 262V560M${x - 6} 262V560M${x + 6} 262V560M${x - 24} 560h48M${x - 28} 574h56"/></g>`;
  }
  return `<svg viewBox="0 0 1600 700" preserveAspectRatio="xMidYMid slice" role="presentation" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">` +
    `<rect width="1600" height="700" fill="${K.navy}"/>` +
    `<rect x="560" width="1040" height="700" fill="${K.navy2}"/>` +
    `<g fill="none" stroke="${K.line}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" opacity="0.75">` +
    `<path d="M700 250H1560L1130 120z"/><path d="M700 250V230H1560V250M690 586H1570M676 602H1584M662 618H1598"/>` +
    `<path d="M1010 190h240M1010 206h240" opacity="0.6"/>${cols}` +
    `</g>` +
    `<g fill="none" stroke="${K.line}" stroke-width="1" opacity="0.35"><path d="M0 640H1600M0 664H1600M0 688H1600"/></g>` +
    `</svg>`;
}

const ICON: Record<IconKey, string> = {
  libro: '<path d="M10 8h24a4 4 0 0 1 4 4v28H14a4 4 0 0 1-4-4z"/><path d="M10 36a4 4 0 0 1 4-4h24M17 16h14M17 22h10"/>',
  balanza: '<path d="M24 8v32M14 40h20M10 14h28"/><path d="M10 14l-6 14a6 6 0 0 0 12 0zM38 14l-6 14a6 6 0 0 0 12 0z"/>',
  nomina: '<rect x="8" y="12" width="32" height="24" rx="2"/><circle cx="24" cy="24" r="6"/><path d="M13 17v0M35 31v0"/>',
  contrato: '<path d="M12 6h18l8 8v28H12z"/><path d="M30 6v8h8M17 22h14M17 28h14M17 34h8"/>',
  edificio: '<path d="M8 42h32M12 42V18l12-8 12 8v24M18 42V26h4v16M26 42V26h4v16"/>',
  sello: '<circle cx="24" cy="20" r="11"/><path d="M18 30l-4 12 10-5 10 5-4-12M20 20l3 3 6-6"/>',
};

/** Ícono de área, 48 × 48, trazo fino. */
export function areaIcon(key: IconKey): string {
  return `<svg viewBox="0 0 48 48" role="presentation" aria-hidden="true" focusable="false" fill="none" stroke="${K.bronze}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">${ICON[key]}</svg>`;
}

/** Monograma del equipo (no es una foto): iniciales en un círculo con doble filete. */
export function monogramSvg(p: Pick<Person, 'initials'>): string {
  return `<svg viewBox="0 0 120 120" role="presentation" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">` +
    `<circle cx="60" cy="60" r="58" fill="${K.navy}"/><circle cx="60" cy="60" r="52" fill="none" stroke="${K.line}" stroke-width="1.5"/><circle cx="60" cy="60" r="48" fill="none" stroke="${K.line}" stroke-width="0.75"/>` +
    `<text x="60" y="73" text-anchor="middle" font-family="'Libre Caslon Text', Georgia, serif" font-size="38" fill="${K.ivory}">${p.initials}</text></svg>`;
}

/** Marca del despacho: «R&O» en un escudo sencillo. */
export function brandSvg(): string {
  return `<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><path d="M16 2l12 4v10c0 7-5 12-12 14C9 28 4 23 4 16V6z" fill="${K.navy}" stroke="${K.line}" stroke-width="1.5"/><path d="M11 21V11h4.2a2.8 2.8 0 0 1 0 5.6H11m4 0l3 4.4" fill="none" stroke="${K.ivory}" stroke-width="1.8"/></svg>`;
}
