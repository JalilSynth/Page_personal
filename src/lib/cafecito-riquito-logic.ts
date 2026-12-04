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
