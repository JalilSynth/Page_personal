/**
 * Ruta del temario de «Academia Polar» (sitio de muestra): los cursos de ejemplo ordenados como un camino de nivel en nivel,
 * con una meta al final. Puro (sin DOM): lo usa el componente de la ruta y lo vigila vitest. Todo es inventado.
 */
import { courses, levels, subjectName, type Level } from './academia-polar';

export type Tono = 'rosa' | 'violeta' | 'verde' | 'naranja';
export interface ParadaRuta {
  /** Identificador estable (también sirve de ancla). */
  key: string;
  titulo: string;
  /** Línea chica sobre el título: edades o «La meta». */
  sobre: string;
  tono: Tono;
  /** Una línea por materia (o por examen de ingreso en la meta). */
  items: { etiqueta: string; texto: string }[];
}

const TONOS: Record<Level, Tono> = { primaria: 'rosa', secundaria: 'violeta', preparatoria: 'verde' };
const HACIA: Record<string, string> = { secundaria: 'Hacia la preparatoria', preparatoria: 'Hacia la universidad' };

/** Un hito por nivel (sin los cursos de ingreso) y uno final con los exámenes de ingreso. Cada curso sale una sola vez. */
export function paradasRuta(): ParadaRuta[] {
  const niveles: ParadaRuta[] = levels.map((l) => ({
    key: l.key,
    titulo: l.name,
    sobre: l.ages,
    tono: TONOS[l.key],
    items: courses
      .filter((c) => c.level === l.key && c.subject !== 'ingreso')
      .map((c) => ({ etiqueta: subjectName(c.subject), texto: c.topics.join(', ').toLowerCase() })),
  }));
  const meta: ParadaRuta = {
    key: 'ingreso',
    titulo: 'Examen de ingreso',
    sobre: 'La meta',
    tono: 'naranja',
    items: courses
      .filter((c) => c.subject === 'ingreso')
      .map((c) => ({ etiqueta: HACIA[c.level] ?? c.name, texto: c.topics.join(', ').toLowerCase() })),
  };
  return [...niveles, meta];
}

/**
 * Avance de la ruta (0 a 1) cuando la «punta» del trazo está a `punta` px del inicio de la ruta, y el primer y último hito
 * están a `primero` y `ultimo` px. Fuera de rango se recorta.
 */
export function avanceRuta(punta: number, primero: number, ultimo: number): number {
  const tramo = ultimo - primero;
  if (!(tramo > 0)) return punta >= primero ? 1 : 0;
  return Math.min(1, Math.max(0, (punta - primero) / tramo));
}

/** ¿Ya llegó el trazo a un hito situado a `y` px? (con una tolerancia mínima por redondeos) */
export const hitoEncendido = (punta: number, y: number) => punta + 0.5 >= y;

/** Valor de `stroke-dashoffset` para un trazo con `pathLength="1"` dibujado hasta `avance`. */
export const desfaseTrazo = (avance: number) => Number((1 - Math.min(1, Math.max(0, avance))).toFixed(3));
