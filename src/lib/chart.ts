/** Utilidades de gráficas SVG en TypeScript plano: escalas, marcas de eje y trazos. Sin DOM. */

export const esc = (s: string | number): string =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Escala lineal de [d0, d1] a [r0, r1]. */
export function scaleLinear(d0: number, d1: number, r0: number, r1: number): (v: number) => number {
  const span = d1 - d0 || 1;
  return (v) => r0 + ((v - d0) / span) * (r1 - r0);
}

/** Marcas «bonitas» (1, 2, 5 × 10^k) que cubren [min, max]. */
export function niceTicks(min: number, max: number, count = 5): number[] {
  if (!(max > min)) return [min];
  const raw = (max - min) / Math.max(count - 1, 1);
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / mag;
  const step = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10) * mag;
  const out: number[] = [];
  for (let v = Math.floor(min / step) * step; ; v += step) {
    out.push(Math.round(v / step) * step);
    if (v >= max - step * 1e-9) break;
  }
  return out;
}

const n1 = (v: number) => (Math.round(v * 10) / 10).toString();

/** Trazo «M x y L x y …»; los `null` cortan la línea. */
export function linePath(pts: Array<[number, number] | null>): string {
  let d = '';
  let pen = false;
  for (const p of pts) {
    if (!p) {
      pen = false;
      continue;
    }
    d += `${pen ? 'L' : 'M'}${n1(p[0])} ${n1(p[1])}`;
    pen = true;
  }
  return d;
}

/** Banda cerrada entre una curva superior y una inferior (misma x). */
export function bandPath(upper: Array<[number, number]>, lower: Array<[number, number]>): string {
  if (!upper.length) return '';
  const up = upper.map((p) => `${n1(p[0])} ${n1(p[1])}`);
  const lo = [...lower].reverse().map((p) => `${n1(p[0])} ${n1(p[1])}`);
  return `M${up.join('L')}L${lo.join('L')}Z`;
}

/** Formato compacto: 12.3 k, 1.2 M. */
export function compact(v: number, locale: string): string {
  return new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(v);
}
