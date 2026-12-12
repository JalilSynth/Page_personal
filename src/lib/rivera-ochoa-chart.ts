/**
 * Gráfica 3D de «Rivera & Ochoa» (sitio de muestra): maqueta de barras sobre un zócalo delgado, en papel y
 * grafito con una sola barra en el acento de la marca. Aquí vive todo lo que se puede calcular sin DOM ni
 * three.js: el acomodo de las barras (normalizado con `barRatios`), cuánto ha subido cada barra con el scroll,
 * la cámara que gira despacio, el encuadre ortográfico de la calculadora y la proyección que dibuja el póster
 * SVG estático con la MISMA cámara que la escena 3D (así el póster y el primer cuadro final coinciden).
 */
import { barRatios } from './rivera-ochoa-logic';

export type V3 = [number, number, number];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Hermite en [0, 1]. */
export const smooth = (t: number) => { const k = clamp01(t); return k * k * (3 - 2 * k); };
/** Salida suave (cúbica) para las transiciones cortas de la calculadora. */
export const easeOut = (t: number) => 1 - (1 - clamp01(t)) ** 3;

/** Colores de la maqueta (de la paleta de rivera-ochoa.css): papel, grafito y el dorado apagado de los filetes. */
export const MAQUETA = { papel: '#f1f2f4', grafito: '#2a3140', acento: '#d6c48f', navy: '#14233f', bronce: '#7a5a22' } as const;

/**
 * Datos de la gráfica del hero: seis periodos de ejemplo (cifras inventadas, decorativas). La última barra va en
 * el acento: el cierre del periodo.
 */
export const HERO_VALORES = [38, 46, 52, 63, 74, 100];

export const HERO = {
  barW: 0.46,
  barD: 0.46,
  gap: 0.3,
  /** Altura de la barra más alta (unidades de escena). */
  maxH: 2.2,
  /** Zócalo: grafito, delgado; su cara de arriba es y = 0. */
  plinto: { w: 4.86, h: 0.12, d: 1.24 },
  /** Fracción de su altura final con la que arranca cada barra (la planta de la maqueta). */
  pie: 0.35,
  /** Con este avance ya terminó de subir la última barra (lo que resta del scroll es solo el giro). */
  fin: 0.85,
  /** Ventana de subida de cada barra, como fracción del avance. */
  tramo: 0.34,
} as const;

export interface Barra { x: number; z: number; w: number; d: number; h: number; acento: boolean }

/** Barras del hero en su estado final, centradas en x sobre el zócalo. */
export function heroBarras(valores: readonly number[] = HERO_VALORES): Barra[] {
  const ratios = barRatios([...valores]);
  const n = ratios.length;
  const paso = HERO.barW + HERO.gap;
  const x0 = -((n - 1) * paso) / 2;
  return ratios.map((r, i) => ({ x: x0 + i * paso, z: 0, w: HERO.barW, d: HERO.barD, h: r * HERO.maxH, acento: i === n - 1 }));
}

/**
 * Avance del scroll sobre el hero (0–1), igual que la línea de tiempo pero medido desde arriba de la página:
 * 0 sin scroll y 1 al recorrer el 80 % del camino hasta el borde inferior del hero.
 */
export function avanceHero(scrollY: number, heroBottom: number): number {
  if (!(heroBottom > 0)) return 0;
  return clamp01(scrollY / (heroBottom * 0.8));
}

/** Cuánto ha subido la barra `i` de `n` (0–1) con el avance `p`: una tras otra, con traslape. */
export function subida(p: number, i: number, n: number): number {
  if (n <= 1) return smooth(p / HERO.fin);
  const inicio = (i * (HERO.fin - HERO.tramo)) / (n - 1);
  return smooth((p - inicio) / HERO.tramo);
}

/** Altura de una barra con el avance `p`: de la planta (`pie`) a su altura final. */
export const alturaEn = (final: number, p: number, i: number, n: number) => final * lerp(HERO.pie, 1, subida(p, i, n));

/**
 * Cámara del hero: gira despacio alrededor de la maqueta con el scroll (unos 20°) a radio y elevación fijos; el
 * punto de mira sube un poco junto con las barras para que la maqueta quede centrada en todo el recorrido.
 */
export const CAMARA = { fov: 26, radio: 8.8, elev: 0.33, az0: -0.66, az1: -0.3, miraY0: 0.12, miraY1: 0.78, aspecto: 960 / 720 } as const;

export function camaraEn(p: number): { pos: V3; mira: V3 } {
  const k = smooth(p);
  const az = lerp(CAMARA.az0, CAMARA.az1, k);
  const mira: V3 = [0, lerp(CAMARA.miraY0, CAMARA.miraY1, k), 0];
  const c = Math.cos(CAMARA.elev);
  return { pos: [CAMARA.radio * Math.sin(az) * c, mira[1] + CAMARA.radio * Math.sin(CAMARA.elev), CAMARA.radio * Math.cos(az) * c], mira };
}

/**
 * Campo de visión vertical (grados) para un lienzo de proporción `aspecto`, con la regla de `preserveAspectRatio
 * meet` del póster: más ancho que el póster, sobra espacio a los lados (mismo campo vertical); más angosto, sobra
 * arriba y abajo (mismo campo horizontal). Así el canvas encuadra la maqueta igual que el SVG en cualquier tamaño.
 */
export function fovPara(aspecto: number, fov: number = CAMARA.fov, base: number = CAMARA.aspecto): number {
  if (!(aspecto > 0) || aspecto >= base) return fov;
  const t = Math.tan((fov * Math.PI) / 360) * (base / aspecto);
  return (Math.atan(t) * 360) / Math.PI;
}

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** Proyector en perspectiva (como PerspectiveCamera.lookAt con up = +y) a coordenadas de un lienzo W × H. */
export function proyector(pos: V3, mira: V3, fov: number, W: number, H: number) {
  const f = norm(sub(mira, pos));
  const r = norm(cross(f, [0, 1, 0]));
  const u = cross(r, f);
  const k = Math.tan((fov * Math.PI) / 360);
  return (p: V3): [number, number, number] => {
    const d = sub(p, pos);
    const z = dot(d, f);
    const x = dot(d, r) / (z * k * (W / H));
    const y = dot(d, u) / (z * k);
    return [((x + 1) / 2) * W, ((1 - y) / 2) * H, z];
  };
}

/* ---- Luz: la misma idea que la escena (cielo/suelo + luz principal arriba a la izquierda) ---- */
export const LUZ = { dir: norm([-2.6, 4.2, 3.2]), cielo: 1.0, suelo: 0.7, clave: 0.6 } as const;

/** Factor de luz difusa de una cara con normal `n` (aproximación del sombreado de la escena para el póster). */
export function luzCara(n: V3): number {
  const hemi = lerp(LUZ.suelo, LUZ.cielo, (n[1] + 1) / 2);
  return Math.min(1.04, hemi * 0.62 + LUZ.clave * Math.max(0, dot(n, LUZ.dir)));
}

const hex = (c: string): V3 => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as V3;
function tono(c: string, k: number): string {
  const [r, g, b] = hex(c).map((v) => Math.round(Math.min(255, v * k)));
  return `#${[r, g, b].map((v) => v!.toString(16).padStart(2, '0')).join('')}`;
}

interface Caja { x: number; y: number; z: number; w: number; h: number; d: number; color: string }

const CARAS: { n: V3; v: V3[] }[] = [
  { n: [0, 1, 0], v: [[-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1]] },
  { n: [0, 0, 1], v: [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]] },
  { n: [0, 0, -1], v: [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]] },
  { n: [1, 0, 0], v: [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]] },
  { n: [-1, 0, 0], v: [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]] },
];

/** Cajas de la maqueta (zócalo + barras) con la altura del avance `p`. Las usa el póster; la escena hace lo mismo con mallas. */
export function cajasMaqueta(p = 1, barras: Barra[] = heroBarras()): Caja[] {
  const { w, h, d } = HERO.plinto;
  const n = barras.length;
  return [
    { x: 0, y: -h / 2, z: 0, w, h, d, color: MAQUETA.grafito },
    ...barras.map((b, i) => { const hh = alturaEn(b.h, p, i, n); return { x: b.x, y: hh / 2, z: b.z, w: b.w, h: hh, d: b.d, color: b.acento ? MAQUETA.acento : MAQUETA.papel }; }),
  ];
}

/**
 * Póster SVG del estado final (lo primero que se pinta, y lo que queda sin JS o con movimiento reducido):
 * las mismas cajas proyectadas con la cámara final, caras ocultas descartadas y orden del fondo al frente.
 * Sin `style` (CSP) y con ids prefijados.
 */
export function posterMaqueta(W = 960, H = 720): string {
  const cam = camaraEn(1);
  const pr = proyector(cam.pos, cam.mira, CAMARA.fov, W, H);
  const f1 = (v: number) => (Math.round(v * 10) / 10).toString();
  const poly = (pts: V3[], attrs: string) => `<path d="M${pts.map((q) => { const [x, y] = pr(q); return `${f1(x)} ${f1(y)}`; }).join('L')}Z" ${attrs}/>`;
  const cajas = cajasMaqueta(1);
  const [plinto, ...barras] = cajas;
  const dist = (c: Caja) => Math.hypot(c.x - cam.pos[0], c.y - cam.pos[1], c.z - cam.pos[2]);
  const caras = (c: Caja) => CARAS
    .filter((k) => dot(k.n, sub(cam.pos, [c.x + (k.n[0] * c.w) / 2, c.y + (k.n[1] * c.h) / 2, c.z + (k.n[2] * c.d) / 2])) > 0)
    .map((k) => poly(k.v.map((v) => [c.x + (v[0] * c.w) / 2, c.y + (v[1] * c.h) / 2, c.z + (v[2] * c.d) / 2] as V3), `fill="${tono(c.color, luzCara(k.n))}"`))
    .join('');
  // Sombras de contacto: elipse difusa bajo el zócalo y un cuadro difuso bajo cada barra (sobre el zócalo).
  const { w, d, h } = HERO.plinto;
  const piso = poly([[-w * 0.6, -h, -d * 0.95], [w * 0.6, -h, -d * 0.95], [w * 0.6, -h, d * 0.95], [-w * 0.6, -h, d * 0.95]], 'fill="url(#ro3-sp)"');
  const bajo = barras.map((b) => { const s = 0.8; return poly([[b.x - b.w * s, 0.001, b.z - b.d * s], [b.x + b.w * s, 0.001, b.z - b.d * s], [b.x + b.w * s, 0.001, b.z + b.d * s], [b.x - b.w * s, 0.001, b.z + b.d * s]], 'fill="url(#ro3-sb)"'); }).join('');
  const orden = [...barras].sort((a, b) => dist(b) - dist(a));
  return `<svg class="ro-poster" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">` +
    `<defs><radialGradient id="ro3-sp"><stop offset="0" stop-color="#000" stop-opacity="0.5"/><stop offset="0.45" stop-color="#000" stop-opacity="0.24"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="ro3-sb"><stop offset="0" stop-color="#000" stop-opacity="0.32"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>` +
    `${piso}${caras(plinto!)}${bajo}${orden.map(caras).join('')}</svg>`;
}

/* ---- Calculadora: tres barras con cámara ortográfica alineadas con las columnas de la gráfica ---- */

/** Inclinación de la vista de la calculadora (radianes): se ve la tapa de las barras sin perder la lectura frontal. */
export const CALC_INCLINA = 0.24;

/**
 * Encuadre ortográfico en píxeles de la pista: la arista frontal de la base queda en el borde inferior del lienzo
 * y la arista trasera de la tapa de una barra completa en el superior. Devuelve los límites verticales de la
 * cámara y la altura (en px de escena) que corresponde a una proporción 1.
 */
export function encuadreCalc(altoPista: number, fondo: number, inclina: number = CALC_INCLINA): { bottom: number; top: number; alto1: number } {
  const s = Math.sin(inclina), c = Math.cos(inclina);
  const bottom = -(fondo / 2) * s;
  return { bottom, top: bottom + altoPista, alto1: Math.max(0, (altoPista - fondo * s) / c) };
}

/** Alturas intermedias de una transición corta: de `desde` a `hasta` con salida suave en t ∈ [0, 1]. */
export function alturasEn(desde: readonly number[], hasta: readonly number[], t: number): number[] {
  const k = easeOut(t);
  return hasta.map((h, i) => lerp(desde[i] ?? 0, h, k));
}

/** Duración de la transición de las barras 3D de la calculadora (ms): corta, como la de las barras 2D. */
export const CALC_MS = 420;
