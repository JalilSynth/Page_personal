/**
 * Dibuja una tarjeta OG de 1200×630 como SVG, con el texto convertido a trazos (fontkitten lee
 * las mismas fuentes Saira del sitio), así que el PNG sale igual en cualquier máquina sin
 * depender de fuentes del sistema ni de un navegador. Diseño heredado del antiguo scripts/og-images.mjs (Playwright, retirado el 2026-12-12)
 * (fase SEO 2026-12-04): fondo de la escena, marco HUD, órbitas y el Sol a la derecha.
 * Desde 2026-12-15 el fondo es la foto real de la escena del hero (src/assets/og-scene.jpg, de
 * scripts/hero-still.mjs) con un degradado a la izquierda para el texto; sin foto, las órbitas de antes.
 */
import type { Font } from 'fontkitten';
import type { OgCard } from './og';
import type { Shaper } from './og-shape';
import { logoShapes, logoViewBox } from './logo';

export const OG_W = 1200;
export const OG_H = 630;

/** Cadena de fuentes: la primera que tenga el glifo (latin, luego latin-ext). */
export type FontChain = Font[] | Shaper;
const isShaper = (c: FontChain): c is Shaper => !Array.isArray(c);
export interface OgFonts { display: FontChain; body: FontChain }
export interface OgColors { bg: string; text: string; text2: string; line: string; primary: string; accent: string; sun: string }

const glyphOf = (chain: Font[], ch: string) => {
  const cp = ch.codePointAt(0)!;
  for (const f of chain) {
    const g = f.glyphForCodePoint(cp);
    if (g.id !== 0) return { f, g };
  }
  const f = chain[0]!;
  return { f, g: f.glyphForCodePoint(cp) };
};

/** Ancho en px de una línea con `tracking` en em entre letras. */
export function measure(chain: FontChain, text: string, size: number, tracking = 0): number {
  if (isShaper(chain)) return chain.measure(text, size);
  let w = 0;
  for (const ch of text) {
    const { f, g } = glyphOf(chain, ch);
    w += (g.advanceWidth / f.unitsPerEm) * size + tracking * size;
  }
  return text.length ? w - tracking * size : 0;
}

/** Chino y japonés: van sin espacios, así que la línea se corta entre palabras (Intl.Segmenter). */
const CJK = /[\u3040-\u30ff\u3400-\u9fff]/;
const NO_START = /^[、。，．：；？！）」』】〉》”’・ー％〜]/;
const NO_END = /[（「『【〈《“‘]$/;
function cjkPieces(word: string): string[] {
  const out: string[] = [];
  for (const { segment } of new Intl.Segmenter(word.match(/[\u3040-\u30ff]/) ? 'ja' : 'zh', { granularity: 'word' }).segment(word)) {
    const last = out.at(-1);
    if (last !== undefined && (NO_START.test(segment) || NO_END.test(last) || !(CJK.test(segment) || CJK.test(last)))) out[out.length - 1] = last + segment;
    else out.push(segment);
  }
  return out;
}

/** Corte en líneas por palabras (nunca parte una palabra). */
export function wrap(chain: FontChain, text: string, size: number, maxW: number, tracking = 0): string[] {
  const lines: string[] = [];
  let cur = '';
  // [pieza, separador que lleva antes]: entre palabras, un espacio; dentro de un texto chino o japonés, nada.
  const pieces = text.split(/\s+/).filter(Boolean).flatMap((w): [string, string][] => (CJK.test(w) ? cjkPieces(w).map((s, i): [string, string] => [s, i ? '' : ' ']) : [[w, ' ']]));
  for (const [word, sep] of pieces) {
    const next = cur ? `${cur}${sep}${word}` : word;
    if (cur && measure(chain, next, size, tracking) > maxW) {
      lines.push(cur);
      cur = word;
    } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines;
}

/** Trazos SVG de una línea de texto con la línea base en (x, y). */
export function textPaths(chain: FontChain, text: string, size: number, x: number, y: number, fill: string, tracking = 0): string {
  if (isShaper(chain)) return chain.paths(text, size, x, y, fill);
  let pen = x;
  const out: string[] = [];
  for (const ch of text) {
    const { f, g } = glyphOf(chain, ch);
    const k = size / f.unitsPerEm;
    const d = g.path.toSVG();
    if (d) out.push(`<path transform="translate(${pen.toFixed(2)} ${y.toFixed(2)}) scale(${k.toFixed(5)} ${(-k).toFixed(5)})" d="${d}"/>`);
    pen += g.advanceWidth * k + tracking * size;
  }
  return `<g fill="${fill}">${out.join('')}</g>`;
}

/** Elige el tamaño mayor con el que el texto cabe en `maxLines` líneas de `maxW`. */
export function fit(chain: FontChain, text: string | string[], sizes: number[], maxW: number, maxLines: number, tracking = 0): { size: number; lines: string[] } {
  for (const size of sizes) {
    const lines = Array.isArray(text) ? text : wrap(chain, text, size, maxW, tracking);
    if (lines.length <= maxLines && lines.every((l) => measure(chain, l, size, tracking) <= maxW)) return { size, lines };
  }
  const size = sizes[sizes.length - 1]!;
  return { size, lines: (Array.isArray(text) ? text : wrap(chain, text, size, maxW, tracking)).slice(0, maxLines) };
}

export const TEXT_X = 80;
export const TITLE_W = 640;
export const SUB_W = 600;
/** Lado del logo en el pie. */
const LOGO_W = 56;
/** Mayúsculas de la etiqueta y el título (con las reglas del español; en alfabetos sin mayúsculas no cambia nada). */
export const upper = (s: string): string => s.toLocaleUpperCase('es');

/** `scene`: data URI (JPEG) de la foto de la escena, 1200×630. */
export function renderCardSvg(card: OgCard, fonts: OgFonts, c: OgColors, scene?: string): string {
  const up = upper;
  // De derecha a izquierda, el texto se alinea al borde derecho de la misma columna (la foto no se voltea).
  const X = isShaper(fonts.body) && fonts.body.rtl ? TEXT_X + TITLE_W : TEXT_X;
  // Las letras del devanagari y del árabe suben y bajan más: líneas más separadas.
  const lead = isShaper(fonts.body) ? 1.3 : /[\u3040-\u30ff\u3400-\u9fff]/.test(card.subtitle) ? 1.12 : 0.92;
  const parts: string[] = [];
  // Etiqueta
  let y = 132;
  parts.push(textPaths(fonts.body, up(card.eyebrow), 22, X, y, c.primary, 0.14));
  // Título (Saira Condensed 700, mayúsculas, hasta 2 líneas)
  const title = Array.isArray(card.title) ? card.title.map(up) : up(card.title);
  // IBM Plex es más ancha que Saira Condensed: si el título cabe en una línea bajando un poco, mejor una.
  const one = isShaper(fonts.display) && typeof title === 'string' ? fit(fonts.display, title, [112, 100, 88, 76], TITLE_W, 1, 0.01) : null;
  const T = one && one.lines.join(' ') === title && measure(fonts.display, one.lines[0]!, one.size) <= TITLE_W ? one : fit(fonts.display, title, [112, 100, 88, 76, 64], TITLE_W, 2, 0.01);
  // Las matras del devanagari sobresalen por arriba de la línea: el título baja un poco más.
  y += 22 + T.size * (/[\u0900-\u097f]/.test(T.lines[0] ?? '') ? 1 : 0.78);
  T.lines.forEach((l, i) => parts.push(textPaths(fonts.display, l, T.size, X, y + i * T.size * lead, c.text, 0.01)));
  y += (T.lines.length - 1) * T.size * lead;
  // Subtítulo (Saira 500, color de acento, hasta 3 líneas)
  const S = fit(fonts.body, card.subtitle, [32, 28, 24], SUB_W, 3);
  y += 28 + S.size * 1.05;
  S.lines.forEach((l, i) => parts.push(textPaths(fonts.body, l, S.size, X, y + i * S.size * 1.25, c.accent)));
  // Pie: el logo y, a su lado, el dominio (de derecha a izquierda, el logo va a la derecha y no se voltea).
  const rtl = X !== TEXT_X;
  parts.push(`<svg x="${rtl ? X - LOGO_W : X}" y="${OG_H - 100}" width="${LOGO_W}" height="${LOGO_W}" viewBox="${logoViewBox}">${logoShapes('logo')}</svg>`);
  parts.push(textPaths(fonts.body, card.footer, 24, rtl ? X - LOGO_W - 16 : X + LOGO_W + 16, OG_H - 64, c.text2, 0.08));

  const orbits = [70, 120, 175, 240, 320, 410].map((r) => `<ellipse cx="1010" cy="330" rx="${r}" ry="${(r * 0.42).toFixed(1)}"/>`).join('');
  const drawn = `<g fill="none" stroke="${c.line}" stroke-width="1.5">${orbits}</g>
<circle cx="1010" cy="330" r="26" fill="${c.sun}"/>
<circle cx="1010" cy="330" r="38" fill="none" stroke="${c.sun}" stroke-opacity="0.35" stroke-width="6"/>
<circle cx="1130" cy="272" r="7" fill="${c.primary}"/>
<circle cx="882" cy="394" r="11" fill="#e8b48a"/>
<circle cx="1210" cy="420" r="9" fill="#e8d08a"/>`;
  // Foto de la escena + velo del color de fondo a la izquierda: el texto queda legible sobre las estrellas.
  const photo = scene
    ? `<defs><linearGradient id="veil" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${c.bg}" stop-opacity="0.92"/><stop offset="0.42" stop-color="${c.bg}" stop-opacity="0.7"/><stop offset="0.62" stop-color="${c.bg}" stop-opacity="0"/></linearGradient></defs>
<image href="${scene}" x="0" y="0" width="${OG_W}" height="${OG_H}" preserveAspectRatio="xMidYMid slice"/>
<rect width="${OG_W}" height="${OG_H}" fill="url(#veil)"/>`
    : drawn;
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${OG_W}" height="${OG_H}" viewBox="0 0 ${OG_W} ${OG_H}">
<rect width="${OG_W}" height="${OG_H}" fill="${c.bg}"/>
${photo}
<rect x="28.5" y="28.5" width="${OG_W - 57}" height="${OG_H - 57}" fill="none" stroke="${c.line}"/>
${parts.join('\n')}
</svg>`;
}
