/**
 * Ilustraciones de producto de «Tierra Alta»: SVG hechos por código (propios, sin fotos ni
 * bancos de imágenes). Los colores van en atributos fill/stroke, no en style, para respetar la CSP
 * y para que el mismo SVG sirva en línea y como archivo suelto (`img/<slug>.svg`).
 */
import type { Kind, Product } from './tierra-alta';

interface Palette { bg: string; a: string; b: string; c: string; ink: string }
const palettes: Record<number, Palette> = {
  1: { bg: '#efe0cb', a: '#b4552f', b: '#e9c9a3', c: '#7d3a1f', ink: '#3a2417' },
  2: { bg: '#e8e3cf', a: '#f3ead6', b: '#b4552f', c: '#8a6a3c', ink: '#3a2e1b' },
  3: { bg: '#e6d3c3', a: '#4a2b1e', b: '#d9b894', c: '#a8472a', ink: '#2b1a12' },
  4: { bg: '#e3e3cf', a: '#6b7a3c', b: '#f1ead7', c: '#46522a', ink: '#2a3018' },
  5: { bg: '#ead8c4', a: '#9b4a2a', b: '#d8a874', c: '#5e2e19', ink: '#2e1b10' },
  6: { bg: '#e2dccb', a: '#3d4f6b', b: '#e9c58a', c: '#a8472a', ink: '#242b38' },
};

type Draw = (p: Palette) => string;

const bands = (xs: number[], y: number, h: number, w: number, fill: string) => xs.map((x) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`).join('');

const art: Record<Kind, Draw> = {
  vase: (p) => `
    <ellipse cx="200" cy="352" rx="92" ry="12" fill="${p.ink}" opacity=".12"/>
    <path d="M168 78h64l-6 44c52 28 84 78 84 132 0 52-34 90-110 90s-110-38-110-90c0-54 32-104 84-132z" fill="${p.a}"/>
    <path d="M151 262c32 14 66 14 98 0M149 292c34 14 68 14 102 0" fill="none" stroke="${p.b}" stroke-width="7" stroke-linecap="round"/>
    <path d="M168 78h64" stroke="${p.c}" stroke-width="8" stroke-linecap="round"/>
    <ellipse cx="200" cy="78" rx="32" ry="7" fill="${p.c}"/>
    ${[0, 1, 2, 3, 4].map((i) => `<circle cx="${150 + i * 25}" cy="${222 + (i % 2) * 6}" r="5" fill="${p.b}"/>`).join('')}`,
  bowl: (p) => `
    <ellipse cx="200" cy="334" rx="112" ry="12" fill="${p.ink}" opacity=".12"/>
    <path d="M70 188h260c0 82-52 142-130 142S70 270 70 188z" fill="${p.a}"/>
    <ellipse cx="200" cy="188" rx="130" ry="26" fill="${p.c}"/>
    <ellipse cx="200" cy="190" rx="112" ry="19" fill="${p.b}"/>
    <path d="M98 232c58 20 146 20 204 0" fill="none" stroke="${p.b}" stroke-width="6" stroke-linecap="round"/>
    <path d="M118 266c44 14 120 14 164 0" fill="none" stroke="${p.c}" stroke-width="6" stroke-linecap="round"/>`,
  plate: (p) => `
    <ellipse cx="200" cy="200" rx="156" ry="156" fill="${p.ink}" opacity=".1" transform="translate(0 8)"/>
    <circle cx="200" cy="200" r="156" fill="${p.a}"/>
    <circle cx="200" cy="200" r="132" fill="none" stroke="${p.b}" stroke-width="4"/>
    <circle cx="200" cy="200" r="112" fill="none" stroke="${p.b}" stroke-width="2"/>
    <circle cx="200" cy="200" r="86" fill="${p.b}"/>
    <circle cx="200" cy="200" r="58" fill="none" stroke="${p.c}" stroke-width="3"/>
    ${Array.from({ length: 16 }, (_, i) => { const t = (i / 16) * Math.PI * 2; return `<line x1="${(200 + Math.cos(t) * 90).toFixed(1)}" y1="${(200 + Math.sin(t) * 90).toFixed(1)}" x2="${(200 + Math.cos(t) * 128).toFixed(1)}" y2="${(200 + Math.sin(t) * 128).toFixed(1)}" stroke="${p.b}" stroke-width="3" stroke-linecap="round"/>`; }).join('')}
    <circle cx="200" cy="200" r="22" fill="${p.c}"/>`,
  jug: (p) => `
    <ellipse cx="190" cy="350" rx="96" ry="11" fill="${p.ink}" opacity=".12"/>
    <path d="M286 150c52-6 62 62 4 100" fill="none" stroke="${p.a}" stroke-width="22" stroke-linecap="round"/>
    <path d="M130 70h112l-10 46c36 20 58 62 58 108 0 66-48 116-104 116s-104-50-104-116c0-46 22-88 58-108z" fill="${p.a}"/>
    <path d="M130 70h112" stroke="${p.c}" stroke-width="10" stroke-linecap="round"/>
    <path d="M118 238c40 18 92 18 132 0M120 268c40 18 90 18 130 0" fill="none" stroke="${p.b}" stroke-width="6" stroke-linecap="round"/>
    <path d="M150 170c14-10 30-14 46-14" fill="none" stroke="${p.b}" stroke-width="6" stroke-linecap="round" opacity=".7"/>`,
  mug: (p) => `
    <ellipse cx="190" cy="340" rx="104" ry="11" fill="${p.ink}" opacity=".12"/>
    <path d="M276 160c58-4 60 74 0 90" fill="none" stroke="${p.a}" stroke-width="20" stroke-linecap="round"/>
    <path d="M100 120h180l-14 190c-1 16-14 28-30 28h-92c-16 0-29-12-30-28z" fill="${p.a}"/>
    <ellipse cx="190" cy="120" rx="90" ry="16" fill="${p.c}"/>
    <ellipse cx="190" cy="122" rx="76" ry="11" fill="${p.ink}" opacity=".55"/>
    ${bands([128, 160, 192, 224], 190, 56, 14, p.b)}
    <rect x="116" y="270" width="148" height="6" rx="3" fill="${p.c}"/>`,
  stripes: (p) => `
    <rect x="42" y="64" width="316" height="272" fill="${p.b}"/>
    ${[0, 1, 2, 3, 4, 5, 6].map((i) => `<rect x="${42 + i * 45}" y="64" width="${i % 3 === 0 ? 30 : i % 3 === 1 ? 14 : 8}" height="272" fill="${i % 2 ? p.c : p.a}"/>`).join('')}
    ${Array.from({ length: 28 }, (_, i) => `<line x1="${50 + i * 11}" y1="336" x2="${50 + i * 11}" y2="362" stroke="${p.b}" stroke-width="3" stroke-linecap="round"/>`).join('')}
    ${Array.from({ length: 28 }, (_, i) => `<line x1="${50 + i * 11}" y1="64" x2="${50 + i * 11}" y2="38" stroke="${p.b}" stroke-width="3" stroke-linecap="round"/>`).join('')}
    <rect x="42" y="64" width="316" height="272" fill="none" stroke="${p.ink}" stroke-opacity=".12" stroke-width="2"/>`,
  diamonds: (p) => `
    <rect x="40" y="60" width="320" height="280" fill="${p.b}"/>
    ${[0, 1, 2].flatMap((r) => [0, 1, 2, 3].map((c) => `<polygon points="${80 + c * 80},${84 + r * 86} ${120 + c * 80},${126 + r * 86} ${80 + c * 80},${168 + r * 86} ${40 + c * 80},${126 + r * 86}" fill="${(r + c) % 2 ? p.a : p.c}"/>`)).join('')}
    ${[0, 1, 2].flatMap((r) => [0, 1, 2, 3].map((c) => `<polygon points="${80 + c * 80},${108 + r * 86} ${96 + c * 80},${126 + r * 86} ${80 + c * 80},${144 + r * 86} ${64 + c * 80},${126 + r * 86}" fill="${p.b}"/>`)).join('')}
    <rect x="40" y="60" width="320" height="280" fill="none" stroke="${p.ink}" stroke-opacity=".15" stroke-width="2"/>`,
  shawl: (p) => `
    <path d="M60 80c60 34 220 34 280 0l10 224c-72 30-228 30-300 0z" fill="${p.a}"/>
    ${[0, 1, 2, 3, 4].map((i) => `<path d="M${52 + i * 2} ${130 + i * 36}c80 22 220 22 296 0" fill="none" stroke="${i % 2 ? p.b : p.c}" stroke-width="${i % 2 ? 6 : 12}"/>`).join('')}
    ${Array.from({ length: 24 }, (_, i) => `<line x1="${62 + i * 11.8}" y1="${296 + Math.sin(i) * 3}" x2="${60 + i * 11.8}" y2="${340 + (i % 3) * 5}" stroke="${p.a}" stroke-width="4" stroke-linecap="round"/>`).join('')}`,
  cushion: (p) => `
    <ellipse cx="200" cy="354" rx="120" ry="10" fill="${p.ink}" opacity=".12"/>
    <path d="M62 86c92-16 184-16 276 0 10 80 10 160 0 240-92 16-184 16-276 0-10-80-10-160 0-240z" fill="${p.a}"/>
    <path d="M62 86c92-16 184-16 276 0 10 80 10 160 0 240-92 16-184 16-276 0-10-80-10-160 0-240z" fill="none" stroke="${p.ink}" stroke-opacity=".15" stroke-width="2"/>
    ${[0, 1, 2, 3].map((i) => `<path d="M${84 + i * 4} ${130 + i * 46}c80 12 160 12 236 0" fill="none" stroke="${i % 2 ? p.c : p.b}" stroke-width="${i % 2 ? 5 : 9}" stroke-linecap="round"/>`).join('')}
    <circle cx="200" cy="110" r="7" fill="${p.ink}" opacity=".5"/>`,
  basket: (p) => `
    <ellipse cx="200" cy="354" rx="112" ry="10" fill="${p.ink}" opacity=".12"/>
    <path d="M96 150c-34-8-34 58 0 52M304 150c34-8 34 58 0 52" fill="none" stroke="${p.c}" stroke-width="14" stroke-linecap="round"/>
    <path d="M92 90h216l-20 246c-1 10-8 16-18 16H130c-10 0-17-6-18-16z" fill="${p.b}"/>
    ${Array.from({ length: 8 }, (_, i) => `<path d="M${100 + i * 1.2} ${112 + i * 28}h${200 - i * 2.4}" stroke="${i % 2 ? p.a : p.c}" stroke-width="9"/>`).join('')}
    ${Array.from({ length: 9 }, (_, i) => `<line x1="${112 + i * 22}" y1="100" x2="${122 + i * 19}" y2="344" stroke="${p.ink}" stroke-opacity=".18" stroke-width="3"/>`).join('')}
    <rect x="90" y="84" width="220" height="14" rx="7" fill="${p.c}"/>`,
  tray: (p) => `
    <ellipse cx="200" cy="200" rx="160" ry="160" fill="${p.ink}" opacity=".1" transform="translate(0 8)"/>
    <circle cx="200" cy="200" r="160" fill="${p.c}"/>
    <circle cx="200" cy="200" r="146" fill="${p.b}"/>
    ${[48, 76, 104, 128].map((r, i) => `<circle cx="200" cy="200" r="${r}" fill="none" stroke="${i % 2 ? p.a : p.c}" stroke-width="7"/>`).join('')}
    ${Array.from({ length: 18 }, (_, i) => { const t = (i / 18) * Math.PI * 2; return `<line x1="200" y1="200" x2="${(200 + Math.cos(t) * 144).toFixed(1)}" y2="${(200 + Math.sin(t) * 144).toFixed(1)}" stroke="${p.ink}" stroke-opacity=".2" stroke-width="3"/>`; }).join('')}
    <circle cx="200" cy="200" r="22" fill="${p.a}"/>`,
};

/** Devuelve el SVG completo. `label` es el texto accesible (role=img). */
export function productSvg(p: Pick<Product, 'kind' | 'tone' | 'name'>, opts: { file?: boolean } = {}): string {
  const pal = palettes[p.tone]!;
  const ns = opts.file ? ' xmlns="http://www.w3.org/2000/svg"' : '';
  return `<svg${ns} viewBox="0 0 400 400" role="img" aria-label="Ilustración de ${p.name}"><rect width="400" height="400" fill="${pal.bg}"/>${art[p.kind](pal)}</svg>`;
}

/** Ilustración de la portada: tres piezas juntas. */
export function heroSvg(): string {
  const a = palettes[1]!, b = palettes[4]!, c = palettes[6]!;
  return `<svg viewBox="0 0 520 440" role="img" aria-label="Ilustración: un jarrón, un cuenco y un rebozo doblado sobre una repisa"><rect width="520" height="440" fill="#ecdcc3"/><circle cx="388" cy="118" r="70" fill="#d98a62" opacity=".55"/>
  <rect x="30" y="360" width="460" height="14" fill="#6f4a2f" opacity=".85"/>
  <g transform="translate(24 52) scale(.78)"><path d="M168 78h64l-6 44c52 28 84 78 84 132 0 52-34 90-110 90s-110-38-110-90c0-54 32-104 84-132z" fill="${a.a}"/><path d="M151 262c32 14 66 14 98 0M149 292c34 14 68 14 102 0" fill="none" stroke="${a.b}" stroke-width="7" stroke-linecap="round"/><ellipse cx="200" cy="78" rx="32" ry="7" fill="${a.c}"/></g>
  <g transform="translate(222 160) scale(.62)"><path d="M70 188h260c0 82-52 142-130 142S70 270 70 188z" fill="${b.a}"/><ellipse cx="200" cy="188" rx="130" ry="26" fill="${b.c}"/><ellipse cx="200" cy="190" rx="112" ry="19" fill="${b.b}"/></g>
  <g transform="translate(330 186) scale(.42)"><rect x="40" y="60" width="320" height="280" fill="${c.b}"/>${[0, 1, 2, 3].map((i) => `<rect x="${60 + i * 78}" y="60" width="${i % 2 ? 14 : 34}" height="280" fill="${i % 2 ? c.c : c.a}"/>`).join('')}</g>
  </svg>`;
}
