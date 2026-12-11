/**
 * Jarrón procedural de «Tierra Alta»: perfil para el torno (LatheGeometry de three.js), silueta
 * para el SVG estático y las cuentas del scroll y del giro. Funciones puras: sin DOM, sin three.js.
 *
 * El perfil es una lista de puntos {x: radio, y: altura} que empieza y termina en el eje (x = 0):
 * centro de la base → pared exterior hacia arriba → labio → pared interior hacia abajo → fondo.
 * El bulto («lump») y el jarrón terminado tienen la misma cantidad de puntos, así que «levantar»
 * el barro es interpolar punto por punto.
 */
export interface Pt { x: number; y: number }

/** Puntos de la pared exterior y de la interior (constantes: no cambian con t). */
export const OUTER = 64;
export const INNER = 12;
/** Total de puntos del perfil: centro de la base + exterior + interior + centro del fondo. */
export const PROFILE_LENGTH = OUTER + INNER + 2;

interface Shape { h: number; r: number[]; wall: number; depth: number }

/** Jarrón terminado (como «Jarrón Ceniza»): base angosta, panza baja, cuello y labio abierto. */
export const VASE: Shape = { h: 1.6, r: [0.36, 0.56, 0.66, 0.58, 0.36, 0.23, 0.31], wall: 0.06, depth: 0.9 };
/** Bulto de barro recién centrado en el torno: bajo, ancho y casi cerrado arriba. */
export const LUMP: Shape = { h: 0.55, r: [0.62, 0.68, 0.66, 0.58, 0.44, 0.26, 0.1], wall: 0.07, depth: 0.12 };

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Catmull-Rom uniforme sobre nudos equiespaciados en u ∈ [0, 1] (extremos repetidos). */
export function radiusAt(knots: readonly number[], u: number): number {
  const n = knots.length - 1;
  const s = clamp01(u) * n;
  const i = Math.min(n - 1, Math.floor(s));
  const f = s - i;
  const k = (j: number) => knots[Math.min(n, Math.max(0, j))]!;
  const p0 = k(i - 1), p1 = k(i), p2 = k(i + 1), p3 = k(i + 2);
  return 0.5 * (2 * p1 + (-p0 + p2) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (-p0 + 3 * p1 - 3 * p2 + p3) * f * f * f);
}

function shapePoints(s: Shape): Pt[] {
  const pts: Pt[] = [{ x: 0, y: 0 }];
  for (let i = 0; i < OUTER; i++) {
    const u = i / (OUTER - 1);
    pts.push({ x: Math.max(0.02, radiusAt(s.r, u)), y: s.h * u });
  }
  // Pared interior: del labio hacia abajo hasta el fondo (depth = fracción de la altura que se ahueca).
  const floorU = 1 - s.depth;
  for (let i = 0; i < INNER; i++) {
    const u = 1 - (i / (INNER - 1)) * s.depth;
    pts.push({ x: Math.max(0, radiusAt(s.r, u) - s.wall), y: s.h * u });
  }
  pts.push({ x: 0, y: s.h * floorU });
  return pts;
}

const LUMP_PTS = /* @__PURE__ */ shapePoints(LUMP);
const VASE_PTS = /* @__PURE__ */ shapePoints(VASE);

/** Perfil del barro: t = 0 bulto, t = 1 jarrón terminado (t fuera de rango se recorta). */
export function potProfile(t: number): Pt[] {
  const k = clamp01(t);
  return VASE_PTS.map((v, i) => {
    const l = LUMP_PTS[i]!;
    return { x: lerp(l.x, v.x, k), y: lerp(l.y, v.y, k) };
  });
}

/** Altura total del perfil (la del labio). */
export const profileHeight = (pts: readonly Pt[]) => Math.max(...pts.map((p) => p.y));

/**
 * Silueta del jarrón para el SVG estático: la pared exterior reflejada en el eje.
 * (cx, baseY) es el centro de la base en el lienzo y `scale` los px por unidad.
 */
export function potSilhouette(pts: readonly Pt[], cx: number, baseY: number, scale: number): string {
  const outer = pts.slice(1, OUTER + 1);
  const f = (n: number) => (Math.round(n * 10) / 10).toString();
  const right = outer.map((p) => `${f(cx + p.x * scale)} ${f(baseY - p.y * scale)}`);
  const left = [...outer].reverse().map((p) => `${f(cx - p.x * scale)} ${f(baseY - p.y * scale)}`);
  return `M${right.join('L')}L${left.join('L')}Z`;
}

/** Interpolación suave de Hermite en [a, b]. */
export function smoothstep(a: number, b: number, v: number): number {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
}

/**
 * Avance del scroll sobre el hero (0–1): 0 arriba del todo; 1 cuando ya se recorrió el 80 % del
 * camino hasta el borde inferior del hero. `heroBottom` es la posición absoluta de ese borde.
 */
export function heroProgress(scrollY: number, heroBottom: number): number {
  if (!(heroBottom > 0)) return 0;
  return clamp01(scrollY / (heroBottom * 0.8));
}

/** Cuánto se ha levantado el barro con el avance p: arranca bajo (0.3) y llega a 1 antes del final. */
export const riseAt = (p: number) => 0.3 + 0.7 * smoothstep(0, 0.85, p);

/** Giro del torno con el avance p, en radianes: vuelta y cuarto a lo largo del hero. */
export const spinAt = (p: number) => clamp01(p) * Math.PI * 2.5;

/** Ángulo normalizado a [0, 360) grados (para aria-valuenow del visor 360°). */
export function toDegrees(rad: number): number {
  const d = Math.round((rad * 180) / Math.PI) % 360;
  return d < 0 ? d + 360 : d;
}

/** Arrastre horizontal → radianes: cruzar el visor completo equivale a una vuelta. */
export const dragToAngle = (dx: number, width: number) => (width > 0 ? (dx / width) * Math.PI * 2 : 0);

/** Paso de teclado del visor: 15° con flechas, 45° con Shift. */
export function keyStep(key: string, shift = false): number {
  const step = ((shift ? 45 : 15) * Math.PI) / 180;
  if (key === 'ArrowRight' || key === 'ArrowUp') return step;
  if (key === 'ArrowLeft' || key === 'ArrowDown') return -step;
  return 0;
}

/**
 * Tono de la superficie en un vértice (0 = barro, 1 = engobe crema), con u = altura relativa en
 * la pared exterior y a = ángulo alrededor del eje. Dos bandas de engobe y una fila de puntos:
 * los puntos rompen la simetría para que se note el giro.
 */
export function slipAt(u: number, a: number): number {
  const band = (c: number, w: number) => 1 - smoothstep(w * 0.6, w, Math.abs(u - c));
  const bands = Math.max(band(0.3, 0.028), band(0.38, 0.028));
  const dots = 12;
  const da = Math.abs((((a / (Math.PI * 2)) * dots) % 1 + 1) % 1 - 0.5) * 2; // 0 en el centro del punto
  const dot = (1 - smoothstep(0.25, 0.45, da)) * (1 - smoothstep(0.015, 0.036, Math.abs(u - 0.5)));
  return clamp01(Math.max(bands, dot));
}
