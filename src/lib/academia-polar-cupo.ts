/**
 * Lugares libres de los grupos de «Academia Polar» (sitio de muestra). Cifras INVENTADAS para la demostración: no se aparta
 * ningún lugar al inscribirse. Puro (sin DOM): lo usan el calendario y la barra que se llena al entrar en pantalla.
 */
import { groups, type Group } from './academia-polar';

/** Máximo de alumnos por grupo (el mismo «10» de las cifras de ejemplo). */
export const CAPACIDAD = 10;

/** Alumnos ya «inscritos» (de ejemplo) por grupo. */
const OCUPADOS: Record<string, number> = {
  g01: 7, g02: 9, g03: 10, g04: 4, g05: 6, g06: 8, g07: 3, g08: 9,
  g09: 5, g10: 7, g11: 2, g12: 6, g13: 8, g14: 5, g15: 3, g16: 4,
};

export interface Cupo { capacidad: number; ocupados: number; libres: number; proporcion: number; texto: string; pocos: boolean }

export function cupoDe(g: Pick<Group, 'id'>): Cupo {
  const ocupados = Math.min(CAPACIDAD, Math.max(0, OCUPADOS[g.id] ?? 0));
  const libres = CAPACIDAD - ocupados;
  const texto = libres === 0 ? 'Grupo lleno' : libres === 1 ? `1 lugar libre de ${CAPACIDAD}` : `${libres} lugares libres de ${CAPACIDAD}`;
  return { capacidad: CAPACIDAD, ocupados, libres, proporcion: libres / CAPACIDAD, texto, pocos: libres <= 2 };
}

/** Todos los grupos con su cupo (para vigilar que no falte ninguno). */
export const cupos = () => groups.map((g) => ({ id: g.id, ...cupoDe(g) }));
