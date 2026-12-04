/**
 * Geometría del póster del hero (vista oblicua 2D desde el sur de la eclíptica).
 * La usan el build (HeroPoster.astro) y el navegador, que reencuadra a Júpiter
 * al cargar y al redimensionar con la regla de frameElongation.
 */
import { compressR, meanLongitude, AU } from './sky';
import { frameElongation, type Rect } from './orbits';
import { labelWidth, placeLabels } from './labels';

export const W = 1600, H = 900;
export const SUN = { x: 1190, y: 420, r: 70 };
/** px del viewBox por unidad comprimida. */
export const S = 50;
/** Aplastamiento de la vista oblicua. */
export const K = 0.3;
export const R_BELT = compressR(2.7);

export const RADII = { mercury: 0.383, venus: 0.949, earth: 1, mars: 0.532, jupiter: 11.21, saturn: 9.45, uranus: 4.01, neptune: 3.88 };
export type PosterPlanetId = keyof typeof RADII;
export const POSTER_PLANETS = Object.keys(RADII) as PosterPlanetId[];

const rad = (d: number) => (d * Math.PI) / 180;
const f = (n: number) => Math.round(n * 10) / 10;

/** Proyección: ψ = lon − cam; ψ = 0 hacia la cámara, 180° detrás del Sol. */
export function project(lonDeg: number, r: number, cam: number) {
  const psi = rad(lonDeg - cam);
  return {
    x: SUN.x - S * r * Math.sin(psi),
    y: SUN.y + S * K * r * Math.cos(psi),
    near: Math.cos(psi), // 1 = hacia la cámara, -1 = detrás del Sol
  };
}

/** Radio en el viewBox: ∝ R^0.55 con el Sol en 1.1, agrandado si está cerca. */
const radius = (p: PosterPlanetId, near: number) => ((SUN.r * 0.14) / 1.1) * RADII[p] ** 0.55 * (1 + 0.18 * near);

export interface PosterPlanet {
  id: PosterPlanetId;
  x: number; y: number; r: number;
  lx: number; ly: number;
  visible: boolean;
  front: boolean;
}

export function posterPlanets(date: Date, cam: number): PosterPlanet[] {
  return POSTER_PLANETS.map((p) => {
    const pos = project(meanLongitude(p, date), compressR(AU[p]!), cam);
    const r = f(radius(p, pos.near));
    const dx = SUN.x - pos.x, dy = SUN.y - pos.y, d = Math.hypot(dx, dy) || 1;
    // Fase: los que están entre la cámara y el Sol se ven en creciente
    const off = r * (0.35 + 0.85 * Math.max(0, pos.near));
    return {
      id: p,
      x: f(pos.x), y: f(pos.y), r,
      lx: f(pos.x + (dx / d) * off), ly: f(pos.y + (dy / d) * off),
      visible: p !== 'jupiter' || pos.near < -0.2,
      front: pos.near > 0,
    };
  });
}

/** Cómo se ve el viewBox en pantalla (px, relativos al hero). */
export interface PosterView {
  /** Escala px / unidad del viewBox. */
  scale: number;
  /** Posición en px del origen del viewBox. */
  ox: number;
  oy: number;
  /** Zona visible del hero. */
  box: Rect;
  /** Placa del texto. */
  plate: Rect | null;
}

/**
 * Vista por defecto del build: 16:10 (1440×900, hero de 1440×819), con la placa
 * medida en esa pantalla. Sin JS se queda este encuadre.
 */
export const VIEW_16_10: PosterView = (() => {
  const w = 1440, h = 819, s = Math.max(w / W, h / H);
  return { scale: s, ox: (w - W * s) / 2, oy: (h - H * s) / 2, box: { x: 0, y: 0, w, h }, plate: { x: 144, y: 231, w: 640, h: 494 } };
})();

/**
 * Longitud de la cámara (grados) que encuadra a Júpiter a la izquierda del Sol.
 * δ = 0 es Júpiter detrás del Sol; δ > 0 lo corre a la izquierda. Elongación
 * desde la cámara en (R_BELT, 0); la fase sale de ahí: sin α = (r_cam / r_J) · sin ε.
 * «Visible» = centro dentro del hero y del lado lejano (near < −0.2, la regla del póster).
 */
export function posterCam(date: Date, view: PosterView): number {
  const RJ = compressR(AU.jupiter!);
  const { box } = view;
  const probe = (delta: number) => {
    const psi = Math.PI - delta;
    const near = Math.cos(psi);
    const jx = RJ * near - R_BELT, jy = RJ * Math.sin(psi);
    const x = view.ox + view.scale * (SUN.x - S * RJ * Math.sin(psi));
    const y = view.oy + view.scale * (SUN.y + S * K * RJ * near);
    const inside = near < -0.2 && x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h;
    return { eps: Math.acos(-jx / Math.hypot(jx, jy)), inside, x, y, r: view.scale * radius('jupiter', near) };
  };
  const delta = frameElongation(probe, view.plate, Math.PI);
  return (((meanLongitude('jupiter', date) - (180 - (delta * 180) / Math.PI)) % 360) + 360) % 360;
}

/**
 * Vista de los 8 planetas para el póster (sin WebGL), la misma del final del
 * alejamiento: cámara lejos, en la longitud `cam`, 24° sobre la eclíptica.
 * Distancias y tamaños con la misma compresión (compressR, R^0.55); el escalado
 * es uno solo, así que los interiores son puntos: los marca el HUD.
 * `fs` = tamaño de letra de las etiquetas en unidades del viewBox.
 */
export const K_ALL = Math.sin((24 * Math.PI) / 180);

export interface OverviewPlanet { id: PosterPlanetId; x: number; y: number; r: number; lx: number; ly: number; m: number }
export interface Overview {
  vw: number; vh: number; fs: number;
  sun: { x: number; y: number; r: number };
  orbits: { rx: number; ry: number }[];
  planets: OverviewPlanet[];
  labels: { id: string; x: number; y: number; lead: [number, number, number, number] | null }[];
}

export function overview(date: Date, cam: number, vw: number, vh: number, fs: number, names: Record<string, string>): Overview {
  const cx = vw / 2, cy = vh / 2;
  const rn = compressR(AU.neptune!);
  const s = Math.min((vw * 0.42) / rn, (vh * 0.42) / (rn * K_ALL));
  const size = (p: PosterPlanetId) => 0.14 * RADII[p] ** 0.55 * s;
  const planets = POSTER_PLANETS.map((p) => {
    const r = compressR(AU[p]!);
    const psi = rad(meanLongitude(p, date) - cam);
    const x = cx - s * r * Math.sin(psi), y = cy + s * K_ALL * r * Math.cos(psi);
    const pr = Math.max(0.6, size(p));
    const dx = cx - x, dy = cy - y, d = Math.hypot(dx, dy) || 1;
    const off = pr * (0.35 + 0.85 * Math.max(0, Math.cos(psi)));
    return { id: p, x: f(x), y: f(y), r: f(pr), lx: f(x + (dx / d) * off), ly: f(y + (dy / d) * off), m: f(Math.max(fs * 0.45, pr * (p === 'saturn' ? 2.25 : 1) + fs * 0.3)) };
  });
  const sunR = 1.1 * s;
  const lh = fs * 1.3;
  const items = [...planets].reverse().map((p) => ({ id: p.id, x: p.x, y: p.y, r: p.m, w: labelWidth((names[p.id] ?? p.id).toUpperCase(), fs), h: lh }));
  const placed = placeLabels(items, { x: fs, y: fs, w: vw - 2 * fs, h: vh - 2 * fs }, [{ x: cx - sunR * 1.6, y: cy - sunR * 1.6, w: sunR * 3.2, h: sunR * 3.2 }]);
  return {
    vw, vh, fs,
    sun: { x: cx, y: cy, r: f(sunR) },
    orbits: POSTER_PLANETS.map((p) => ({ rx: f(s * compressR(AU[p]!)), ry: f(s * K_ALL * compressR(AU[p]!)) })),
    planets,
    labels: placed.map((l) => ({ id: l.id, x: f(l.x), y: f(l.y + lh * 0.78), lead: l.lead ? (l.lead.map(f) as [number, number, number, number]) : null })),
  };
}
