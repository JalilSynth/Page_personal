/** Lógica pura (sin datos ni DOM) de «Un cafecito riquito riquito»: filtro del menú, total del pedido y horarios de recogida. */
export const ALL = 'todos';
export const MAX_QTY = 9;

/** Precio con código de moneda junto a la cifra: «$45 MXN». Nunca «MX$» ni «$» solo. */
export const mxn = (n: number) => `$${n.toLocaleString('es-MX')} MXN`;

/** ¿Un producto de esta categoría pasa el filtro? `ALL` deja pasar todo. */
export const matches = (filter: string, cat: string) => filter === ALL || filter === cat;
export const countText = (n: number) => (n === 0 ? 'Ningún producto con ese filtro.' : n === 1 ? 'Mostrando 1 producto.' : `Mostrando ${n} productos.`);

/** Cantidad válida: entero entre 0 y MAX_QTY (lo demás, 0). */
export const clampQty = (q: number) => (Number.isFinite(q) ? Math.min(MAX_QTY, Math.max(0, Math.trunc(q))) : 0);

export type Cart = Record<string, number>;
/** Total del pedido: suma cantidad × precio; ignora productos que no existen. */
export const orderTotal = (cart: Cart, prices: Record<string, number>) =>
  Object.entries(cart).reduce((sum, [id, q]) => sum + (prices[id] === undefined ? 0 : clampQty(q) * prices[id]!), 0);
export const orderCount = (cart: Cart, prices: Record<string, number>) =>
  Object.entries(cart).reduce((sum, [id, q]) => sum + (prices[id] === undefined ? 0 : clampQty(q)), 0);

const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return h! * 60 + m!; };
const toText = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
/** Horas de recogida de «HH:MM» a «HH:MM» (incluidos los dos extremos) cada `step` minutos. */
export function pickupSlots(open = '08:00', close = '19:30', step = 30): string[] {
  const out: string[] = [];
  for (let m = toMin(open); m <= toMin(close); m += step) out.push(toText(m));
  return out;
}

/* ---- Movimiento: todo puro (sin DOM) para poder probarlo ---- */
export const clamp01 = (n: number) => (Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0);
const seg = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
const ease = (t: number) => 1 - (1 - t) * (1 - t);
const r3 = (n: number) => Math.round(n * 1000) / 1000;

/** Avance 0→1 de la portada mientras pasa: `top` es la distancia del borde superior de la portada al de la ventana (negativa al bajar). */
export const scrollProgress = (top: number, height: number, span = 0.6) => (height > 0 ? r3(clamp01(-top / (height * span))) : 0);

export interface PourStage { jug: number; stream: number; pool: number; poolOpacity: number; heartLine: number; heartFill: number }
/** Etapas de la portada para un avance `p`: jarra, chorro (stroke-dashoffset), mancha de leche (scale), corazón (trazo y relleno). Con p = 1 queda el latte art terminado. */
export function pourStage(p: number): PourStage {
  const q = clamp01(p);
  const draw = seg(q, 0.06, 0.2), erase = seg(q, 0.7, 0.82);
  return {
    jug: r3(seg(q, 0, 0.08) * (1 - seg(q, 0.78, 0.9))),
    stream: r3(1 - draw - erase),
    pool: r3(0.12 + 0.88 * ease(seg(q, 0.15, 0.72))),
    poolOpacity: r3(seg(q, 0.15, 0.22)),
    heartLine: r3(1 - seg(q, 0.72, 0.92)),
    heartFill: r3(seg(q, 0.9, 1)),
  };
}

/** Tope de productos con el que la taza del resumen se ve llena. */
export const FILL_LIMIT = 6;
/** Nivel 0–1 de la taza del resumen: productos / tope. */
export const fillLevel = (count: number, limit = FILL_LIMIT) => (limit > 0 && Number.isFinite(count) ? r3(clamp01(count / limit)) : 0);

/** Bebidas calientes del menú (las que llevan vapor suave). */
const HOT = new Set(['espresso', 'americano', 'cortado', 'capuchino', 'latte-vainilla', 'moka', 'cafe-olla', 'v60', 'chemex', 'prensa', 'aeropress', 'chocolate', 'chai', 'te-hierbas']);
export const isHot = (id: string) => HOT.has(id);
