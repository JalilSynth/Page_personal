/**
 * Texto con composición real para las tarjetas OG en árabe e hindi: HarfBuzz une las letras y coloca los
 * signos, y bidi-js ordena las partes latinas y las cifras dentro del árabe. Solo corre en el build.
 * El resto de los idiomas no lo necesita: og-render.ts dibuja glifo por glifo.
 */
import { readFileSync } from 'node:fs';
import * as hb from 'harfbuzzjs';
import bidiFactory from 'bidi-js';

const bidi = bidiFactory();

export interface Shaper {
  rtl: boolean;
  /** Ancho en px. */
  measure(text: string, size: number): number;
  /** Trazos SVG con la línea base en (x, y); en árabe, x es el borde derecho. */
  paths(text: string, size: number, x: number, y: number, fill: string): string;
  /** true si la fuente dibuja todo el texto (sin glifos vacíos). */
  covers(text: string): boolean;
}

/** Corta el texto en tramos de una sola dirección y los devuelve en orden visual. */
export function visualRuns(text: string, rtl: boolean): { text: string; rtl: boolean }[] {
  const { levels } = bidi.getEmbeddingLevels(text, rtl ? 'rtl' : 'ltr');
  const runs: { text: string; level: number }[] = [];
  let at = 0;
  for (const ch of text) {
    const level = levels[at]!;
    const last = runs.at(-1);
    if (last && last.level === level) last.text += ch;
    else runs.push({ text: ch, level });
    at += ch.length;
  }
  // Regla L2 de UAX #9: del nivel más alto al impar más bajo, se invierte cada secuencia contigua.
  const top = Math.max(0, ...runs.map((r) => r.level));
  for (let lv = top; lv >= 1; lv--) {
    for (let i = 0; i < runs.length; i++) {
      if (runs[i]!.level < lv) continue;
      let j = i;
      while (j + 1 < runs.length && runs[j + 1]!.level >= lv) j++;
      runs.splice(i, j - i + 1, ...runs.slice(i, j + 1).reverse());
      i = j;
    }
  }
  return runs.map((r) => ({ text: r.text, rtl: r.level % 2 === 1 }));
}

export function shaper(ttf: string, rtl: boolean): Shaper {
  const file = readFileSync(ttf);
  const face = new hb.Face(new hb.Blob(new Uint8Array(file).buffer));
  const font = new hb.Font(face);
  const glyphs = (text: string) =>
    visualRuns(text, rtl).flatMap((run) => {
      const buf = new hb.Buffer();
      buf.addText(run.text);
      buf.guessSegmentProperties();
      buf.setDirection(run.rtl ? hb.Direction.RTL : hb.Direction.LTR);
      hb.shape(font, buf);
      const pos = buf.getGlyphPositions();
      return buf.getGlyphInfos().map((g, i) => ({ id: g.codepoint, ...pos[i]! }));
    });
  const width = (text: string) => glyphs(text).reduce((w, g) => w + g.xAdvance, 0) / face.upem;
  return {
    rtl,
    measure: (text, size) => width(text) * size,
    paths(text, size, x, y, fill) {
      const k = size / face.upem;
      let pen = rtl ? x - width(text) * size : x;
      const out: string[] = [];
      for (const g of glyphs(text)) {
        const d = font.glyphToPath(g.id);
        if (d) out.push(`<path transform="translate(${(pen + g.xOffset * k).toFixed(2)} ${(y - g.yOffset * k).toFixed(2)}) scale(${k.toFixed(5)} ${(-k).toFixed(5)})" d="${d}"/>`);
        pen += g.xAdvance * k;
      }
      return `<g fill="${fill}">${out.join('')}</g>`;
    },
    covers: (text) => glyphs(text).every((g) => g.id !== 0),
  };
}
