/**
 * Acomodo de etiquetas HUD alrededor de puntos (planetas) sin que se encimen.
 * Lo usan el póster (en el build) y la escena 3D al alejarse (src/scene/zoom.ts).
 * Sin DOM: el ancho del texto se estima con la fuente mono (MONO_EM por carácter).
 */
import type { Rect } from './orbits';

/** Ancho de un carácter mono en em (ui-monospace, Cascadia Mono y Consolas rondan 0.55–0.6). */
export const MONO_EM = 0.62;
/** Ideogramas y kana ocupan un em completo. */
const em = (ch: string) => (/[\u3040-\u30ff\u3400-\u9fff]/.test(ch) ? 1 : MONO_EM);
export const labelWidth = (text: string, px: number, tracking = 0.08) => [...text].reduce((w, ch) => w + px * (em(ch) + tracking), 0);

export interface LabelIn {
  id: string;
  /** Centro del marcador (px). */
  x: number;
  y: number;
  /** Radio del marcador (px). */
  r: number;
  /** Caja de la etiqueta (px). */
  w: number;
  h: number;
}

export interface LabelOut {
  id: string;
  /** Esquina superior izquierda de la caja. */
  x: number;
  y: number;
  /** Índice del candidato elegido (para la histéresis). */
  k: number;
  /** Línea guía del borde del marcador a la caja; null si la etiqueta va pegada. */
  lead: [number, number, number, number] | null;
}

/** Direcciones de prueba: derecha, izquierda, diagonales y luego arriba/abajo. */
const DIRS: [number, number][] = [[1, 0], [-1, 0], [0.71, -0.71], [-0.71, -0.71], [0.71, 0.71], [-0.71, 0.71], [0, -1], [0, 1]];
/** Distancias extra (px) más allá del marcador. */
const STEPS = [5, 20, 36, 54, 76];
const GAP = 3;

const overlap = (a: Rect, b: Rect) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

function candidate(l: LabelIn, k: number): { box: Rect; ax: number; ay: number; d: number } {
  const [dx, dy] = DIRS[k % DIRS.length]!;
  const d = l.r + STEPS[Math.floor(k / DIRS.length)]!;
  const ax = l.x + dx * d, ay = l.y + dy * d;
  // La caja toca el punto de anclaje por el lado que mira al marcador.
  const x = dx > 0.3 ? ax : dx < -0.3 ? ax - l.w : ax - l.w / 2;
  const y = dy > 0.3 ? ay : dy < -0.3 ? ay - l.h : ay - l.h / 2;
  return { box: { x, y, w: l.w, h: l.h }, ax, ay, d };
}

export const CANDIDATES = DIRS.length * STEPS.length;

/**
 * Coloca cada etiqueta en el primer candidato libre: dentro de `box`, sin tocar
 * `avoid` (p. ej. el Sol), otros marcadores ni etiquetas ya puestas. Si `prev`
 * trae el candidato del frame anterior y sigue libre, se queda (sin parpadeo).
 * Si ninguno está libre, toma el de menor traslape. El orden de entrada es la prioridad.
 */
export function placeLabels(items: LabelIn[], box: Rect, avoid: Rect[] = [], prev: Record<string, number> = {}): LabelOut[] {
  const markers: Rect[] = items.map((l) => ({ x: l.x - l.r - GAP, y: l.y - l.r - GAP, w: 2 * (l.r + GAP), h: 2 * (l.r + GAP) }));
  const placed: Rect[] = [];
  const out: LabelOut[] = [];
  items.forEach((l, i) => {
    const cost = (k: number) => {
      const { box: b } = candidate(l, k);
      const pad = { x: b.x - GAP, y: b.y - GAP, w: b.w + 2 * GAP, h: b.h + 2 * GAP };
      let c = 0;
      if (b.x < box.x || b.y < box.y || b.x + b.w > box.x + box.w || b.y + b.h > box.y + box.h) c += b.w * b.h;
      for (const a of avoid) c += overlap(pad, a);
      markers.forEach((m, j) => { if (j !== i) c += overlap(pad, m); });
      for (const p of placed) c += overlap(pad, p);
      return c;
    };
    let best = -1, bestCost = Infinity;
    const p = prev[l.id];
    if (p != null && p >= 0 && p < CANDIDATES && cost(p) === 0) best = p;
    else for (let k = 0; k < CANDIDATES; k++) {
      const c = cost(k);
      if (c < bestCost) { bestCost = c; best = k; }
      if (c === 0) break;
    }
    const c = candidate(l, best);
    placed.push(c.box);
    const [dx, dy] = DIRS[best % DIRS.length]!;
    const lead: LabelOut['lead'] = c.d - l.r > STEPS[0]! + 1 ? [l.x + dx * (l.r + 2), l.y + dy * (l.r + 2), c.ax, c.ay] : null;
    out.push({ id: l.id, x: c.box.x, y: c.box.y, k: best, lead });
  });
  return out;
}
