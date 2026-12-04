/**
 * Lógica pura de «Grupo Basalto» (sitio de muestra): filtros del portafolio y estimador de la
 * cotización SIMULADA. Sin datos de contenido, sin DOM y sin Astro: la importa el script del cliente
 * y las pruebas, así que debe mantenerse pequeña.
 */
export interface ProjectFilter { type: string; status: string; year: string }
export interface ProjectKey { type: string; status: string; year: string }

/** Un valor vacío significa «todos». */
export function matchesProject(p: ProjectKey, f: ProjectFilter): boolean {
  return (!f.type || p.type === f.type) && (!f.status || p.status === f.status) && (!f.year || p.year === f.year);
}

export type WorkType = 'residencial' | 'comercial' | 'industrial';
export type Term = 'holgado' | 'normal' | 'urgente';

/** Tarifas de EJEMPLO por m² (MXN, sin IVA). No son precios reales. */
export const RATE: Record<WorkType, number> = { residencial: 14500, comercial: 17000, industrial: 9800 };
export const TERM_FACTOR: Record<Term, number> = { holgado: 1, normal: 1.05, urgente: 1.12 };
export const M2_MIN = 20;
export const M2_MAX = 100000;

export interface Estimate { low: number; high: number }

/** Rango de ejemplo: tarifa × m² × factor de plazo, ±10 %, redondeado a miles. */
export function estimate(type: WorkType, m2: number, term: Term): Estimate {
  const base = RATE[type] * m2 * TERM_FACTOR[term];
  const r = (n: number) => Math.round(n / 1000) * 1000;
  return { low: r(base * 0.9), high: r(base * 1.1) };
}

export function validM2(raw: string): number | null {
  if (!/^\d{1,6}$/.test(raw.trim())) return null;
  const n = Number(raw);
  return n >= M2_MIN && n <= M2_MAX ? n : null;
}

export const money = (n: number) => `$${n.toLocaleString('es-MX')} MXN`;
