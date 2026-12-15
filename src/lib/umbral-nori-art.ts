/**
 * Ilustraciones PROVISIONALES de Umbral Nori, hechas por código (SVG): cada platillo en vista 3/4, una capa
 * por grupo. Las reemplazan los recortes generados (un PNG/AVIF con alfa por capa) cuando Jalil apruebe el
 * estilo; la página no cambia: mismas capas, mismas posiciones.
 *
 * Coordenadas: viewBox 0 0 400 400. Cada capa sale en su posición «armada» y trae data-dy, cuánto subir o
 * bajar para la vista explosionada (la aplica el script con transform). data-y es la altura (en el
 * viewBox) de su etiqueta en la vista explosionada.
 */
import type { Dish, Layer, LayerKind } from './umbral-nori';

const CX = 175, RX = 112, RY = 36;
const THICK: Partial<Record<LayerKind, number>> = {
  rice: 30, nori: 6, filling: 22, tempura: 14, 'topping-fish': 12, 'topping-avocado': 12, batter: 16,
};
const shade = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(c * k)));
  return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => f(c).toString(16).padStart(2, '0')).join('')}`;
};
// pseudoaleatorio estable (mismas figuras en cada build)
const rng = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 2147483647, 7) || 1;

/** Cilindro en 3/4: cara superior en y, costado de alto t. */
const disc = (y: number, t: number, c: string, rx = RX, ry = RY) =>
  `<path d="M${CX - rx} ${y}v${t}a${rx} ${ry} 0 0 0 ${2 * rx} 0v${-t}z" fill="${shade(c, 0.78)}"/>` +
  `<ellipse cx="${CX}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}"/>`;

/** Puntos dentro de la cara superior. */
const dots = (y: number, n: number, r: () => number, f: (x: number, yy: number, k: number) => string, rx = RX - 8, ry = RY - 4) => {
  let s = '';
  for (let k = 0; k < n; k++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r());
    s += f(CX + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d, k);
  }
  return s;
};

function drawLayer(l: Layer, y: number, r: () => number): string {
  const t = THICK[l.kind] ?? 0;
  switch (l.kind) {
    case 'rice':
      return disc(y, t, l.color) + dots(y, 70, r, (x, yy) => `<ellipse cx="${x.toFixed(1)}" cy="${yy.toFixed(1)}" rx="3.2" ry="1.6" fill="#fffdf7" stroke="#e7dcc6" stroke-width=".6"/>`);
    case 'nori':
      return disc(y, t, l.color, RX - 14, RY - 5);
    case 'filling':
      return disc(y, t, '#f3eee2', RX - 18, RY - 6) +
        dots(y, 14, r, (x, yy, k) => `<rect x="${(x - 9).toFixed(1)}" y="${(yy - 6).toFixed(1)}" width="18" height="11" rx="3" fill="${k % 3 === 2 ? l.accent : l.color}" transform="rotate(${Math.round(r() * 60 - 30)} ${x.toFixed(1)} ${yy.toFixed(1)})"/>`, RX - 40, RY - 12);
    case 'tempura':
    case 'batter': {
      let rim = '';
      for (let k = 0; k <= 24; k++) {
        const a = Math.PI * (k / 24);
        rim += `<circle cx="${(CX - Math.cos(a) * RX).toFixed(1)}" cy="${(y + t + Math.sin(a) * RY).toFixed(1)}" r="${(5 + r() * 4).toFixed(1)}" fill="${shade(l.color, 0.85 + r() * 0.25)}"/>`;
      }
      return disc(y, t, l.color) + rim + dots(y, 26, r, (x, yy) => `<circle cx="${x.toFixed(1)}" cy="${yy.toFixed(1)}" r="${(3 + r() * 4).toFixed(1)}" fill="${shade(l.color, 1.12)}"/>`);
    }
    case 'topping-fish':
    case 'topping-avocado': {
      let s = '';
      for (let k = -2; k <= 2; k++) {
        const x = CX + k * 40;
        s += `<g transform="rotate(${k * 6} ${x} ${y})"><path d="M${x - 34} ${y}q34 ${-RY + 6} 68 0v${t}q-34 ${RY - 2} -68 0z" fill="${shade(l.color, 0.85)}"/><path d="M${x - 34} ${y}q34 ${-RY + 6} 68 0q-34 ${RY - 10} -68 0z" fill="${l.color}"/>` +
          (l.kind === 'topping-fish' ? `<path d="M${x - 20} ${y - 6}q20 -10 40 0M${x - 24} ${y + 2}q24 -10 48 0" stroke="${l.accent}" stroke-width="2.4" fill="none" opacity=".8"/>` : '') + '</g>';
      }
      return s;
    }
    case 'sauce': {
      let p = `M${CX - RX + 16} ${y}`;
      for (let k = 0; k < 7; k++) p += `q${16} ${k % 2 ? 22 : -22} ${32} 0`;
      return `<path d="${p}" fill="none" stroke="${l.color}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
    case 'seeds':
      return dots(y, 46, r, (x, yy) => `<ellipse cx="${x.toFixed(1)}" cy="${yy.toFixed(1)}" rx="3" ry="1.8" fill="${l.color}" stroke="${shade(l.color, 0.7)}" stroke-width=".6" transform="rotate(${Math.round(r() * 180)} ${x.toFixed(1)} ${yy.toFixed(1)})"/>`);
    case 'herb':
      return dots(y, 22, r, (x, yy) => `<circle cx="${x.toFixed(1)}" cy="${yy.toFixed(1)}" r="4.5" fill="none" stroke="${l.color}" stroke-width="2.6"/>`);
    case 'citrus':
      return `<path d="M${CX - 46} ${y}a46 46 0 0 0 92 0z" fill="${l.color}" stroke="#f7f0c0" stroke-width="5"/>` +
        [-50, -20, 20, 50].map((d) => `<path d="M${CX} ${y}l${Math.round(Math.sin((d * Math.PI) / 180) * 40)} ${Math.round(Math.cos((d * Math.PI) / 180) * 40)}" stroke="#f7f0c0" stroke-width="2.4"/>`).join('');
    case 'shrimp':
      return `<path d="M${CX + 70} ${y - 10}c-10 60 -130 70 -150 10c-8 -26 14 -40 30 -30c16 10 6 30 30 30c30 0 40 -20 50 -30z" fill="${l.color}"/>` +
        [0, 1, 2, 3].map((k) => `<path d="M${CX - 40 + k * 28} ${y + 2 + (k % 2) * 6}q6 18 -2 30" stroke="${l.accent}" stroke-width="3" fill="none"/>`).join('') +
        `<path d="M${CX + 70} ${y - 10}l24 -18l-6 26z" fill="${shade(l.color, 0.8)}"/>`;
    case 'squid':
      return `<ellipse cx="${CX + 20}" cy="${y}" rx="78" ry="26" fill="${l.color}"/><path d="M${CX + 92} ${y}l24 -16v32z" fill="${l.color}"/>` +
        [0, 1, 2, 3, 4].map((k) => `<path d="M${CX - 56} ${y - 12 + k * 6}q-30 ${k * 4 - 8} -52 ${k * 3}" stroke="${l.accent}" stroke-width="4" fill="none" stroke-linecap="round"/>`).join('');
    case 'skewer':
      return `<rect x="${CX - 150}" y="${y - 4}" width="300" height="8" rx="4" fill="${l.color}" transform="rotate(-8 ${CX} ${y})"/>`;
    case 'cheese':
      return `<path d="M${CX - 50} ${y - 20}l50 -24l50 24v50l-50 24l-50 -24z" fill="${shade(l.color, 0.82)}"/><path d="M${CX - 50} ${y - 20}l50 -24l50 24l-50 24z" fill="${l.color}"/><path d="M${CX} ${y + 4}v50" stroke="${shade(l.color, 0.7)}" stroke-width="2"/>`;
    case 'panko':
      return dots(y, 60, r, (x, yy) => `<path d="M${x.toFixed(1)} ${yy.toFixed(1)}l${(4 + r() * 5).toFixed(1)} ${(-2 - r() * 3).toFixed(1)}l${(2 + r() * 3).toFixed(1)} ${(4 + r() * 3).toFixed(1)}z" fill="${shade(l.color, 0.85 + r() * 0.3)}"/>`, RX, RY + 4);
    case 'mochi':
      // mochi abierto: media cáscara (cuenco)
      return `<path d="M${CX - 92} ${y}a92 80 0 0 0 184 0z" fill="${shade(l.color, 0.9)}"/><ellipse cx="${CX}" cy="${y}" rx="92" ry="26" fill="${shade(l.color, 0.97)}"/><ellipse cx="${CX}" cy="${y + 2}" rx="70" ry="18" fill="${shade(l.color, 0.8)}"/>`;
    case 'cream':
      return `<circle cx="${CX}" cy="${y}" r="54" fill="${l.color}"/><ellipse cx="${CX - 18}" cy="${y - 20}" rx="18" ry="10" fill="#fff" opacity=".35"/>`;
  }
  return '';
}

export interface Placed { layer: Layer; y: number; dy: number; labelY: number }

/**
 * Recortes reales (cuando existan): manifiesto que escribe scripts/umbral-nori-assets.mjs. Cada recorte es
 * un WebP cuadrado con alfa, alineado al mismo viewBox 400×400 y en su posición ARMADA; la vista
 * explosionada lo mueve igual que a la capa vectorial. Lo que falte sigue dibujándose por código.
 */
export interface DishAssets { full?: boolean; layers?: string[] }
export interface AssetManifest { base: string; dishes: Record<string, DishAssets> }

const img = (href: string) => `<image href="${href}" x="0" y="0" width="400" height="400" preserveAspectRatio="xMidYMid meet"/>`;
const layerKey = (k: number, l: Layer) => `${k}-${l.kind}`;

/** Nombres de archivo que espera cada platillo (sin extensión): «full» y una capa por recorte, de arriba abajo. */
export const expectedAssetNames = (d: Dish): string[] => ['full', ...d.layers.map((l, k) => layerKey(k, l))];

/** Posiciones armada y explosionada de cada capa (de arriba abajo, como en los datos). */
export function place(d: Dish): Placed[] {
  const n = d.layers.length;
  const out: Placed[] = [];
  // armado: de abajo hacia arriba; las capas sin grosor (salsas, semillas) quedan sobre la superior
  let top = d.cat === 'rollos' ? 268 : 230;
  const ys: number[] = new Array(n);
  for (let k = n - 1; k >= 0; k--) {
    const t = THICK[d.layers[k]!.kind] ?? 0;
    if (d.cat !== 'rollos') { ys[k] = 210; continue; }
    if (t) { top -= t; ys[k] = top; } else ys[k] = top - 3;
  }
  if (d.cat === 'postres') d.layers.forEach((l, k) => (ys[k] = l.kind === 'mochi' ? 230 : 212));
  for (let k = 0; k < n; k++) {
    const ex = n === 1 ? 200 : 64 + (k * 286) / (n - 1);
    out.push({ layer: d.layers[k]!, y: ys[k]!, dy: ex - ys[k]!, labelY: ex });
  }
  return out;
}

/** SVG del platillo; con `layers`, un grupo por capa (data-dy) para la vista explosionada. */
export function dishSvg(d: Dish, opts: { layers?: boolean; title?: string; assets?: AssetManifest } = {}): string {
  const r = rng(hash(d.id));
  const placed = place(d);
  const real = opts.assets?.dishes[d.id];
  const href = (name: string) => `${opts.assets!.base}/${d.id}/${name}.webp`;
  let body = `<ellipse cx="${CX}" cy="${d.cat === 'rollos' ? 290 : 300}" rx="140" ry="30" fill="#000" opacity=".28"/>`;
  if (!opts.layers && real?.full) {
    body += img(href('full'));
  } else if (d.cat === 'postres' && !opts.layers) {
    // mochi cerrado en el carrusel
    const dough = (d.layers.find((l) => l.kind === 'mochi') ?? d.layers[0]!).color;
    body += `<ellipse cx="${CX}" cy="230" rx="96" ry="82" fill="${dough}"/><ellipse cx="${CX - 30}" cy="196" rx="30" ry="16" fill="#fff" opacity=".4"/><ellipse cx="${CX}" cy="290" rx="80" ry="12" fill="${shade(dough, 0.8)}" opacity=".6"/>`;
  } else {
    // se dibuja de abajo hacia arriba para que la capa superior quede encima
    for (let k = placed.length - 1; k >= 0; k--) {
      const p = placed[k]!;
      const key = layerKey(k, p.layer);
      // el rng avanza igual con o sin recorte: las capas vectoriales que queden no cambian de forma
      const vec = drawLayer(p.layer, p.y, r);
      const g = real?.layers?.includes(key) ? img(href(key)) : vec;
      body += opts.layers ? `<g class="un-ly" data-dy="${p.dy.toFixed(1)}">${g}</g>` : g;
    }
  }
  const title = opts.title ? `<title>${opts.title}</title>` : '';
  const aria = opts.title ? 'role="img"' : 'aria-hidden="true" focusable="false"';
  return `<svg viewBox="0 0 400 400" ${aria}>${title}${body}</svg>`;
}

/** Logo: un umbral (marco japonés, torii estilizado) que encierra una ola de nori. Original. */
export const logoSvg = () =>
  `<svg class="un-logo" viewBox="0 0 40 40" aria-hidden="true" focusable="false"><path d="M4 9h32M7 14h26" stroke="#e8553f" stroke-width="3" stroke-linecap="round"/><path d="M11 14v22M29 14v22" stroke="#f4ede0" stroke-width="3" stroke-linecap="round"/><path d="M13 30c3-4 6-4 7-1s4 3 7-1" fill="none" stroke="#8fb36a" stroke-width="2.4" stroke-linecap="round"/></svg>`;
