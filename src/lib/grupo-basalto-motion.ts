/**
 * Lógica pura del movimiento de «Grupo Basalto» (sitio de muestra): avance de la obra según el scroll,
 * tramos, nombre de la etapa, contadores y FLIP del portafolio. Sin DOM ni Astro: la usan el chunk perezoso
 * del cliente y las pruebas. El calendario de la obra 3D vive en grupo-basalto-obra.ts.
 */
export const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);

/**
 * Avance 0..1 de la obra: 0 cuando el borde superior de la sección entra por abajo (90 % del alto de la
 * ventana) y 1 cuando su borde inferior llega a ese mismo punto, o sea, ya se ve completa.
 */
export function scrollProgress(top: number, height: number, vh: number): number {
  if (height <= 0) return 1;
  return clamp01((vh * 0.9 - top) / height);
}

/** Tramo local 0..1 de `p` entre `from` y `to` (para encadenar etapas y niveles). */
export function segment(p: number, from: number, to: number): number {
  if (to <= from) return p >= to ? 1 : 0;
  return clamp01((p - from) / (to - from));
}

/** Nombre de la etapa dominante, para resaltar el paso de la lista (acabados = fachada y vidrio). */
export function stageName(p: number): 'terreno' | 'estructura' | 'acabados' {
  return p < 0.2 ? 'terreno' : p < 0.62 ? 'estructura' : 'acabados';
}

/** Valor entero que va mostrando un contador en el instante `t` (0..1), con ease-out cúbico. */
export function countAt(final: number, t: number): number {
  const k = clamp01(t);
  return k >= 1 ? final : Math.round(final * (1 - Math.pow(1 - k, 3)));
}

/** «120,000» → 120000. NaN si no hay dígitos. */
export function parseCount(text: string): number {
  const d = text.replace(/[^\d]/g, '');
  return d ? Number(d) : NaN;
}

export const formatCount = (n: number) => n.toLocaleString('es-MX');

export interface Box { left: number; top: number; width: number; height: number }

/** Desplazamiento inverso FLIP (de dónde venía respecto a donde quedó). Null si no se movió. */
export function flipDelta(first: Box, last: Box): { dx: number; dy: number } | null {
  const dx = Math.round((first.left - last.left) * 10) / 10;
  const dy = Math.round((first.top - last.top) * 10) / 10;
  return Math.abs(dx) < 1 && Math.abs(dy) < 1 ? null : { dx, dy };
}

export type SortKey = '' | 'recientes' | 'superficie';
export interface SortItem { id: number; year: number; m2: number }

/** Orden del portafolio. Vacío = el original; los empates conservan el orden original. */
export function orderProjects(items: SortItem[], sort: SortKey): number[] {
  const a = [...items];
  if (sort === 'recientes') a.sort((x, y) => y.year - x.year || x.id - y.id);
  else if (sort === 'superficie') a.sort((x, y) => y.m2 - x.m2 || x.id - y.id);
  else a.sort((x, y) => x.id - y.id);
  return a.map((i) => i.id);
}
