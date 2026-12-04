/**
 * Lógica pura de la agenda simulada de «Clínica Alba» (sitio de muestra). Sin datos de la clínica,
 * para que el chunk del navegador sea mínimo. Los horarios «ocupados» son deterministas (no hay
 * agenda real): solo sirven para que la demo se sienta como un calendario.
 */
export const WEEKDAY_SLOTS = ['09:00', '10:00', '11:00', '12:00', '13:00', '16:00', '17:00', '18:00'];
export const SATURDAY_SLOTS = ['09:00', '10:00', '11:00', '12:00', '13:00'];

export const isoDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Los próximos `n` días de atención (sin domingos) a partir de mañana. */
export function nextDays(from: Date, n = 6): Date[] {
  const out: Date[] = [];
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  while (out.length < n) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0) out.push(new Date(d));
  }
  return out;
}

const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

/** Horarios libres (de ejemplo) de un médico en una fecha ISO. Siempre quedan al menos 2. */
export function freeSlots(doctor: string, iso: string): string[] {
  const [y, m, d] = iso.split('-').map(Number);
  const dow = new Date(y!, m! - 1, d).getDay();
  if (dow === 0) return [];
  const base = dow === 6 ? SATURDAY_SLOTS : WEEKDAY_SLOTS;
  const free = base.filter((t) => hash(`${doctor}|${iso}|${t}`) % 10 >= 3);
  return free.length >= 2 ? free : base.slice(0, 2);
}
