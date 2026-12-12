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
 * Avance de la ruta (0 a 1) cuando la «punta» de lectura está a `punta` px del inicio de la lista y los hitos (las estrellas
 * de la lista) están a `ys` px. Va por tramos: al llegar al hito k el avance vale exactamente k / (n − 1), así la estrella
 * k del camino 3D se enciende a la vez que la de la tarjeta, aunque las tarjetas midan distinto. Fuera de rango se recorta.
 */
export function avanceTramos(punta: number, ys: readonly number[]): number {
  const n = ys.length;
  if (n < 2) return n === 1 && punta >= ys[0]! ? 1 : 0;
  if (punta <= ys[0]!) return 0;
  for (let i = 0; i < n - 1; i++) {
    const a = ys[i]!, b = ys[i + 1]!;
    if (punta < b) return b > a ? (i + (punta - a) / (b - a)) / (n - 1) : (i + 1) / (n - 1);
  }
  return 1;
}
