/**
 * Ilustraciones de «Grupo Basalto»: alzados y volúmenes dibujados por código (propios, sin fotos de
 * terceros). Colores en atributos fill/stroke, no en style, para respetar la CSP. Los ids de patrón
 * llevan prefijo para no chocar cuando varias piezas conviven en la misma página.
 */
import type { Project } from './grupo-basalto';

const K = { ink: '#1b1b1a', conc: '#d3d1cc', conc2: '#b9b7b1', conc3: '#8e8c86', yel: '#ffc800', line: '#55534f' };

/** Textura de concreto: puntos y poros muy finos. */
function concrete(id: string, bg: string, dot: string) {
  return `<pattern id="${id}" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="${bg}"/><g fill="${dot}"><circle cx="3" cy="5" r="1"/><circle cx="14" cy="3" r="0.8"/><circle cx="20" cy="12" r="1.1"/><circle cx="8" cy="16" r="0.9"/><circle cx="17" cy="21" r="0.8"/><circle cx="2" cy="22" r="0.7"/></g></pattern>`;
}

function crane(x: number, ground: number, top: number) {
  const w = 120;
  return `<g stroke="${K.ink}" stroke-width="3" fill="none"><path d="M${x} ${ground}V${top}" stroke-width="6" stroke="${K.yel}"/><path d="M${x - 40} ${top}H${x + 150}" stroke-width="6" stroke="${K.yel}"/><path d="M${x} ${top}L${x - 40} ${top + 24}M${x} ${top}L${x + 110} ${top + 3}M${x + 130} ${top}V${top + 46}"/><path d="M${x - 6} ${top + 12}l${w * 0.6} -10" stroke-width="1.5"/></g><rect x="${x + 122}" y="${top + 46}" width="16" height="12" fill="${K.yel}"/>`;
}

function windows(x: number, y: number, cols: number, rows: number, w: number, h: number, gx: number, gy: number, fill: string) {
  let s = '';
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) s += `<rect x="${x + c * (w + gx)}" y="${y + r * (h + gy)}" width="${w}" height="${h}"/>`;
  return `<g fill="${fill}">${s}</g>`;
}

/** Pieza de portafolio, 800 × 500. El estado cambia el dibujo: entregado (sólido), en obra (grúa), en proyecto (trazo de plano). */
export function projectSvg(p: Project): string {
  const id = `bc-${p.slug}`;
  const g = 430;
  const planned = p.status === 'en-proyecto';
  const fill = planned ? 'none' : `url(#${id})`;
  const stroke = planned ? `stroke="${K.ink}" stroke-width="2.5" stroke-dasharray="10 6"` : `stroke="${K.ink}" stroke-width="3"`;
  let body = '';
  switch (p.kind) {
    case 'torre': {
      const rows = Math.min(p.levels, 14);
      body = `<rect x="270" y="${g - 30 - rows * 24}" width="250" height="${30 + rows * 24}" fill="${fill}" ${stroke}/>` +
        windows(290, g - 10 - rows * 24, 6, rows, 24, 12, 8, 12, planned ? 'none' : K.ink) +
        `<rect x="520" y="${g - 110}" width="160" height="110" fill="${fill}" ${stroke}/><rect x="150" y="${g - 70}" width="120" height="70" fill="${fill}" ${stroke}/>` +
        `<rect x="262" y="${g - 36 - rows * 24}" width="266" height="8" fill="${K.ink}"/>`;
      break;
    }
    case 'casas':
      body = [[90, 190, 130], [220, 260, 170], [400, 210, 150], [550, 280, 160]].map(([x, h, w]) =>
        `<rect x="${x}" y="${g - h! / 1.6}" width="${w}" height="${h! / 1.6}" fill="${fill}" ${stroke}/><rect x="${x! - 6}" y="${g - h! / 1.6 - 10}" width="${w! + 12}" height="10" fill="${K.ink}"/>` +
        `<rect x="${x! + 16}" y="${g - h! / 1.6 + 22}" width="${w! * 0.45}" height="34" fill="${planned ? 'none' : K.ink}"/><rect x="${x! + w! * 0.62}" y="${g - 64}" width="26" height="64" fill="${K.yel}" stroke="${K.ink}" stroke-width="2"/>`).join('');
      break;
    case 'plaza': {
      let cols = '';
      for (let i = 0; i < 9; i++) cols += `<rect x="${90 + i * 75}" y="${g - 160}" width="10" height="160" fill="${K.ink}"/>`;
      body = `<rect x="80" y="${g - 230}" width="640" height="26" fill="${K.yel}" ${stroke}/><rect x="90" y="${g - 204}" width="620" height="204" fill="${fill}" ${stroke}/>${cols}` +
        windows(120, g - 130, 6, 1, 62, 90, 40, 0, planned ? 'none' : K.ink) + `<rect x="80" y="${g - 18}" width="640" height="8" fill="${K.ink}"/>`;
      break;
    }
    case 'nave': {
      let saw = '';
      for (let i = 0; i < 6; i++) saw += `<path d="M${70 + i * 110} ${g - 150}l0 -50l110 50z" fill="${planned ? 'none' : K.conc3}" ${stroke}/>`;
      let doors = '';
      for (let i = 0; i < 7; i++) doors += `<rect x="${95 + i * 90}" y="${g - 92}" width="62" height="92" fill="${planned ? 'none' : K.ink}"/><rect x="${95 + i * 90}" y="${g - 96}" width="62" height="8" fill="${K.yel}"/>`;
      body = `<rect x="70" y="${g - 150}" width="660" height="150" fill="${fill}" ${stroke}/>${saw}${doors}`;
      break;
    }
    case 'oficinas': {
      let bands = '';
      for (let i = 0; i < 9; i++) bands += `<rect x="300" y="${g - 36 - i * 36}" width="210" height="14" fill="${planned ? 'none' : K.ink}"/>`;
      body = `<rect x="290" y="${g - 346}" width="230" height="346" fill="${fill}" ${stroke}/>${bands}<rect x="520" y="${g - 360}" width="50" height="360" fill="${K.conc2}" ${stroke}/><rect x="170" y="${g - 90}" width="120" height="90" fill="${fill}" ${stroke}/><rect x="570" y="${g - 60}" width="110" height="60" fill="${fill}" ${stroke}/>`;
      break;
    }
    case 'lofts': {
      body = `<path d="M110 ${g}V${g - 190}L400 ${g - 280}L690 ${g - 190}V${g}z" fill="${fill}" ${stroke}/>` +
        windows(150, g - 160, 7, 3, 44, 30, 22, 26, planned ? 'none' : K.ink) +
        `<path d="M110 ${g - 190}L400 ${g - 280}L690 ${g - 190}" fill="none" stroke="${K.yel}" stroke-width="8"/>`;
      break;
    }
  }
  const crn = p.status === 'en-obra' ? crane(630, g, g - 330) : '';
  return `<svg viewBox="0 0 800 500" role="img" aria-label="Dibujo de ${p.name}: alzado de un proyecto ${p.type} con volúmenes de concreto${p.status === 'en-obra' ? ' y una grúa en obra' : ''}${planned ? ' en trazo de plano' : ''}">
  <defs>${concrete(id, K.conc, K.conc3)}${concrete(`${id}-b`, K.conc2, K.conc3)}</defs>
  <rect width="800" height="500" fill="${K.conc2}"/>
  <rect y="${g}" width="800" height="70" fill="url(#${id}-b)"/>
  <path d="M0 ${g}H800" stroke="${K.ink}" stroke-width="4"/>
  ${body}${crn}
  <g stroke="${K.ink}" stroke-width="1.5" opacity="0.55"><path d="M40 40v26M40 53h26M760 40v26M760 53h-26"/></g>
</svg>`;
}

/** Portada a sangre: alzado en plano (retícula, cotas y torre) sobre fondo oscuro. 1600 × 760, recorte «slice». */
export function heroSvg(): string {
  let floors = '';
  for (let i = 0; i < 16; i++) floors += `<path d="M1010 ${660 - i * 34}h300" stroke="${K.line}" stroke-width="1.5"/>`;
  let wins = '';
  for (let r = 0; r < 15; r++) for (let c = 0; c < 8; c++) wins += `<rect x="${1026 + c * 36}" y="${630 - r * 34 + 4}" width="22" height="14" fill="${(r * 3 + c * 5) % 7 === 0 ? K.yel : K.conc3}" opacity="${(r * 3 + c * 5) % 7 === 0 ? 1 : 0.55}"/>`;
  return `<svg viewBox="0 0 1600 760" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Alzado en plano de una torre en construcción, con retícula, cotas y una grúa amarilla sobre fondo gris oscuro">
  <defs>
    <pattern id="hb-grid" width="80" height="80" patternUnits="userSpaceOnUse"><path d="M80 0H0V80" fill="none" stroke="${K.line}" stroke-width="1" opacity="0.55"/></pattern>
    <pattern id="hb-grid2" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M16 0H0V16" fill="none" stroke="${K.line}" stroke-width="0.5" opacity="0.3"/></pattern>
    ${concrete('hb-conc', '#2a2a28', '#3d3c39')}
  </defs>
  <rect width="1600" height="760" fill="${K.ink}"/>
  <rect width="1600" height="760" fill="url(#hb-grid2)"/>
  <rect width="1600" height="760" fill="url(#hb-grid)"/>
  <rect y="660" width="1600" height="100" fill="url(#hb-conc)"/>
  <path d="M0 660H1600" stroke="${K.conc}" stroke-width="3"/>
  <rect x="1000" y="116" width="320" height="544" fill="#232321" stroke="${K.conc}" stroke-width="3"/>
  ${floors}${wins}
  <rect x="1320" y="410" width="170" height="250" fill="#232321" stroke="${K.conc}" stroke-width="3"/>
  <rect x="780" y="520" width="220" height="140" fill="#232321" stroke="${K.conc}" stroke-width="3"/>
  <g stroke="${K.yel}" stroke-width="8" fill="none"><path d="M1230 116V-10"/><path d="M1130 20H1480"/><path d="M1230 20L1190 62M1230 20L1450 24" stroke-width="3"/><path d="M1400 20V140" stroke-width="3"/></g>
  <rect x="1390" y="140" width="22" height="18" fill="${K.yel}"/>
  <g stroke="${K.conc3}" stroke-width="1.5" fill="none"><path d="M960 116H1000M960 660H1000M968 116V660"/><path d="M1000 700H1320M1000 692v16M1320 692v16"/></g>
  <g fill="${K.conc3}" font-family="Barlow Condensed, sans-serif" font-size="22"><text x="912" y="392" transform="rotate(-90 912 392)" text-anchor="middle">ALZADO NORTE · ESC. 1:200 · EJEMPLO</text><text x="1160" y="728" text-anchor="middle">32.00 m</text></g>
</svg>`;
}
