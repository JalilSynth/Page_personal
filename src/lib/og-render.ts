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

export const OG_W = 1200;
export const OG_H = 630;

/** Cadena de fuentes: la primera que tenga el glifo (latin, luego latin-ext). */
export type FontChain = Font[];
export interface OgFonts { display: FontChain; body: FontChain }
export interface OgColors { bg: string; text: string; text2: string; line: string; primary: string; accent: string; sun: string }

const glyphOf = (chain: FontChain, ch: string) => {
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
  let w = 0;
  for (const ch of text) {
    const { f, g } = glyphOf(chain, ch);
    w += (g.advanceWidth / f.unitsPerEm) * size + tracking * size;
  }
  return text.length ? w - tracking * size : 0;
}

/** Corte en líneas por palabras (nunca parte una palabra). */
export function wrap(chain: FontChain, text: string, size: number, maxW: number, tracking = 0): string[] {
  const lines: string[] = [];
  let cur = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = cur ? `${cur} ${word}` : word;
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

/** `scene`: data URI (JPEG) de la foto de la escena, 1200×630. */
export function renderCardSvg(card: OgCard, fonts: OgFonts, c: OgColors, scene?: string): string {
  const up = (s: string) => s.toLocaleUpperCase('es');
  const parts: string[] = [];
  // Etiqueta
  let y = 132;
  parts.push(textPaths(fonts.body, up(card.eyebrow), 22, TEXT_X, y, c.primary, 0.14));
  // Título (Saira Condensed 700, mayúsculas, hasta 2 líneas)
  const title = Array.isArray(card.title) ? card.title.map(up) : up(card.title);
  const T = fit(fonts.display, title, [112, 100, 88, 76, 64], TITLE_W, 2, 0.01);
  y += 22 + T.size * 0.78;
  T.lines.forEach((l, i) => parts.push(textPaths(fonts.display, l, T.size, TEXT_X, y + i * T.size * 0.92, c.text, 0.01)));
  y += (T.lines.length - 1) * T.size * 0.92;
  // Subtítulo (Saira 500, color de acento, hasta 3 líneas)
  const S = fit(fonts.body, card.subtitle, [32, 28, 24], SUB_W, 3);
  y += 28 + S.size * 1.05;
  S.lines.forEach((l, i) => parts.push(textPaths(fonts.body, l, S.size, TEXT_X, y + i * S.size * 1.25, c.accent)));
  // Pie
  parts.push(textPaths(fonts.body, card.footer, 24, TEXT_X, OG_H - 64, c.text2, 0.08));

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
