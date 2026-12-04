/**
 * Ilustraciones de «Clínica Alba»: SVG hechos por código (propios, sin fotos de personas ni bancos
 * de imágenes). Colores en atributos fill/stroke, no en style, para respetar la CSP.
 */
import type { Doctor, Icon } from './clinica-alba';

export function heroSvg(): string {
  return `<svg viewBox="0 0 520 440" role="img" aria-label="Ilustración: la fachada de una clínica con puerta de vidrio, una cruz azul y plantas en la entrada">
  <rect width="520" height="440" fill="#dff0ee"/>
  <circle cx="414" cy="96" r="52" fill="#fbe9c6"/>
  <path d="M0 330c90-40 170-10 260-24s180-46 260-6v140H0z" fill="#bfe0db"/>
  <rect x="86" y="132" width="348" height="236" rx="14" fill="#ffffff"/>
  <rect x="86" y="132" width="348" height="46" rx="14" fill="#14727a"/>
  <rect x="86" y="160" width="348" height="18" fill="#14727a"/>
  <g fill="#ffffff"><rect x="244" y="62" width="32" height="92" rx="9"/><rect x="214" y="92" width="92" height="32" rx="9"/></g>
  <g fill="#14727a"><rect x="253" y="71" width="14" height="74" rx="5"/><rect x="223" y="101" width="74" height="14" rx="5"/></g>
  <rect x="226" y="236" width="68" height="132" rx="8" fill="#d3ebe8"/>
  <rect x="226" y="236" width="68" height="132" rx="8" fill="none" stroke="#14727a" stroke-width="4"/>
  <path d="M260 236v132" stroke="#14727a" stroke-width="3"/>
  <circle cx="250" cy="304" r="3.5" fill="#14727a"/><circle cx="270" cy="304" r="3.5" fill="#14727a"/>
  ${[112, 332].map((x) => `<g><rect x="${x}" y="206" width="76" height="66" rx="8" fill="#d3ebe8" stroke="#14727a" stroke-width="4"/><path d="M${x + 38} 206v66M${x} 239h76" stroke="#14727a" stroke-width="3"/></g>`).join('')}
  <rect x="86" y="368" width="348" height="12" rx="6" fill="#0f4a4f"/>
  <g><rect x="48" y="326" width="34" height="42" rx="6" fill="#e8b48c"/><path d="M65 330c-26-22-30-54-14-76 18 22 22 50 14 76zM65 330c24-18 34-46 24-70-20 18-26 42-24 70z" fill="#4c9a8a"/></g>
  <g><rect x="438" y="332" width="34" height="36" rx="6" fill="#e8b48c"/><path d="M455 336c-22-18-26-46-12-66 16 18 20 42 12 66zM455 336c20-14 28-38 20-58-16 14-22 34-20 58z" fill="#3f8a7c"/></g>
  </svg>`;
}

const glyph: Record<Icon, string> = {
  general: '<path d="M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z" fill="#14727a"/>',
  pediatria: '<circle cx="12" cy="12" r="8" fill="none" stroke="#14727a" stroke-width="2.4"/><circle cx="9" cy="10.5" r="1.4" fill="#14727a"/><circle cx="15" cy="10.5" r="1.4" fill="#14727a"/><path d="M8.6 14.2c1.8 2 4.9 2 6.8 0" fill="none" stroke="#14727a" stroke-width="2.2" stroke-linecap="round"/>',
  gineco: '<circle cx="12" cy="9" r="5" fill="none" stroke="#14727a" stroke-width="2.4"/><path d="M12 14v7M9 18h6" fill="none" stroke="#14727a" stroke-width="2.4" stroke-linecap="round"/>',
  derma: '<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z" fill="none" stroke="#14727a" stroke-width="2.4" stroke-linejoin="round"/><path d="M9.5 15a2.6 2.6 0 0 0 2.5 2.4" fill="none" stroke="#14727a" stroke-width="2" stroke-linecap="round"/>',
  cardio: '<path d="M12 20S4 15 4 9.5A4.2 4.2 0 0 1 12 8a4.2 4.2 0 0 1 8 1.5C20 15 12 20 12 20z" fill="none" stroke="#14727a" stroke-width="2.4" stroke-linejoin="round"/>',
  nutricion: '<path d="M12 8c-3-2-8-1-8 5 0 4 3 8 5 8 1.5 0 2-.8 3-.8s1.5.8 3 .8c2 0 5-4 5-8 0-6-5-7-8-5z" fill="none" stroke="#14727a" stroke-width="2.4" stroke-linejoin="round"/><path d="M12 8c0-2 1-3.5 3-4.5" fill="none" stroke="#14727a" stroke-width="2.4" stroke-linecap="round"/>',
};
export const iconSvg = (i: Icon) => `<svg viewBox="0 0 24 24" aria-hidden="true">${glyph[i]}</svg>`;

/** Avatar ilustrado (no es la foto de nadie): cabeza, cabello y bata, con colores del perfil. */
export function avatarSvg(d: Doctor): string {
  const hair = [
    `<path d="M30 46c-2-16 6-24 18-24s20 8 18 24c-4-8-10-12-18-12s-14 4-18 12z" fill="${d.hair}"/>`,
    `<path d="M31 44c-1-14 7-21 17-21s18 7 17 21c-3-6-8-9-17-9s-14 3-17 9z" fill="${d.hair}"/>`,
    `<path d="M28 60c-4-20 4-38 20-38s24 18 20 38c-2-10-4-20-8-24-8 2-16 2-24 0-4 4-6 14-8 24z" fill="${d.hair}"/>`,
  ][d.hairStyle];
  return `<svg viewBox="0 0 96 96" aria-hidden="true"><rect width="96" height="96" fill="#dff0ee"/>
  <path d="M10 96c2-20 16-30 38-30s36 10 38 30z" fill="${d.coat}"/><path d="M40 66l8 14 8-14" fill="none" stroke="#14727a" stroke-width="3" stroke-linejoin="round"/>
  <rect x="42" y="54" width="12" height="16" rx="5" fill="${d.skin}"/>
  ${d.hairStyle === 2 ? hair : ''}
  <ellipse cx="48" cy="44" rx="16" ry="18" fill="${d.skin}"/>
  ${d.hairStyle !== 2 ? hair : `<path d="M32 42c2-12 8-16 16-16s14 4 16 16c-6-6-10-8-16-8s-10 2-16 8z" fill="${d.hair}"/>`}
  <circle cx="42" cy="46" r="1.8" fill="#2b2118"/><circle cx="54" cy="46" r="1.8" fill="#2b2118"/>
  <path d="M43 53c3 2.5 7 2.5 10 0" fill="none" stroke="#2b2118" stroke-width="1.8" stroke-linecap="round"/></svg>`;
}
