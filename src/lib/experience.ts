/**
 * Años de experiencia que se citan en los textos. Se calculan en cada build para que no se queden viejos.
 * Jalil confirmó 7 años de Python el 2026-12-24; la fecha de inicio sale de ahí (años cumplidos, sin redondear hacia arriba).
 */
export const PYTHON_SINCE = '2019-12-24';

/** Años completos entre dos fechas (UTC). */
export function fullYears(since: string, now: Date = new Date()): number {
  const s = new Date(`${since}T00:00:00Z`);
  const y = now.getUTCFullYear() - s.getUTCFullYear();
  const before = now.getUTCMonth() < s.getUTCMonth() || (now.getUTCMonth() === s.getUTCMonth() && now.getUTCDate() < s.getUTCDate());
  return before ? y - 1 : y;
}

export const pythonYears = fullYears(PYTHON_SINCE);
