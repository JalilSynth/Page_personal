/**
 * Mini quiz de «Academia Polar» (sitio de muestra): 3 preguntas y la lógica de revisión. Puro (sin DOM) y sin guardar nada.
 * Es un juego de ejemplo: no mide el nivel de nadie ni promete resultados.
 */
export interface Opcion { id: string; texto: string }
export interface Pregunta {
  id: string;
  materia: string;
  texto: string;
  opciones: Opcion[];
  correcta: string;
  /** Se dice al acertar. */
  explicacion: string;
  /** Se dice al fallar (sin revelar la respuesta). */
  pista: string;
}

export const preguntas: Pregunta[] = [
  { id: 'mate', materia: 'Matemáticas', texto: '¿Cuánto es 3/4 de 20?',
    opciones: [{ id: 'a', texto: '5' }, { id: 'b', texto: '12' }, { id: 'c', texto: '15' }, { id: 'd', texto: '16' }], correcta: 'c',
    explicacion: 'Se divide 20 entre 4 (da 5) y se multiplica por 3: 15.',
    pista: 'Primero busca cuánto vale un cuarto de 20 y luego toma tres de esos cuartos.' },
  { id: 'fisica', materia: 'Física', texto: 'Un coche va a 60 km/h, siempre igual, durante 2 horas. ¿Cuántos kilómetros recorre?',
    opciones: [{ id: 'a', texto: '30 km' }, { id: 'b', texto: '62 km' }, { id: 'c', texto: '120 km' }], correcta: 'c',
    explicacion: 'Distancia = velocidad × tiempo: 60 × 2 = 120 km.',
    pista: 'Recuerda que la distancia es la velocidad multiplicada por el tiempo.' },
  { id: 'ingles', materia: 'Inglés', texto: '¿Cuál de estas oraciones en inglés es correcta?',
    opciones: [{ id: 'a', texto: 'She don’t like coffee.' }, { id: 'b', texto: 'She doesn’t like coffee.' }, { id: 'c', texto: 'She not likes coffee.' }], correcta: 'b',
    explicacion: 'Con she se usa doesn’t y el verbo queda sin la «s»: doesn’t like.',
    pista: 'Fíjate en el auxiliar que va con she y en si el verbo principal lleva «s».' },
];

export const TOTAL = preguntas.length;
export const preguntaPorId = (id: string) => preguntas.find((p) => p.id === id);

export type Veredicto = 'vacia' | 'correcta' | 'incorrecta' | 'desconocida';
export interface Revision { veredicto: Veredicto; mensaje: string }

/** Revisa una respuesta. `opcion` vacía o nula = no eligió nada; ids que no existen = «desconocida» (nunca cuenta como acierto). */
export function revisar(preguntaId: string, opcion: string | null | undefined): Revision {
  const p = preguntaPorId(preguntaId);
  if (!p) return { veredicto: 'desconocida', mensaje: 'No encontré esa pregunta.' };
  if (!opcion) return { veredicto: 'vacia', mensaje: 'Elige una respuesta antes de comprobar.' };
  if (!p.opciones.some((o) => o.id === opcion)) return { veredicto: 'desconocida', mensaje: 'Esa opción no existe en la pregunta.' };
  return opcion === p.correcta
    ? { veredicto: 'correcta', mensaje: `Correcto. ${p.explicacion}` }
    : { veredicto: 'incorrecta', mensaje: `Todavía no. ${p.pista}` };
}

/** Resultados comprobados hasta ahora: pregunta → ¿acertó? (las no comprobadas no aparecen). */
export type Resultados = Record<string, boolean>;
export interface Puntaje { aciertos: number; comprobadas: number; total: number; completo: boolean }

export function puntaje(r: Resultados): Puntaje {
  const ids = preguntas.map((p) => p.id).filter((id) => id in r);
  const aciertos = ids.filter((id) => r[id] === true).length;
  return { aciertos, comprobadas: ids.length, total: TOTAL, completo: ids.length === TOTAL };
}

const n = (k: number, uno: string, varios: string) => (k === 1 ? uno : varios);

/** Mensaje de resumen (vacío si aún no se comprueba nada). */
export function resumen(p: Puntaje): string {
  if (p.comprobadas === 0) return '';
  if (!p.completo) return `Llevas ${p.aciertos} ${n(p.aciertos, 'correcta', 'correctas')} de ${p.comprobadas} ${n(p.comprobadas, 'comprobada', 'comprobadas')}.`;
  if (p.aciertos === p.total) return `Las ${p.total} correctas. Es un juego de ejemplo: no se guarda nada ni mide tu nivel.`;
  return `${p.aciertos} de ${p.total} correctas. Cambia una respuesta y vuelve a comprobar, o reinicia. Es un juego de ejemplo: no se guarda nada.`;
}
