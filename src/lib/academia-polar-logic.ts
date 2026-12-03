/** Lógica pura (sin datos) de «Academia Polar»: filtro de cursos. Mínima para el chunk del navegador. */
export const ALL = 'todos';
/** ¿Un curso con este nivel y materia pasa el filtro? `ALL` deja pasar todo. */
export const matches = (fLevel: string, fSubject: string, level: string, subject: string) =>
  (fLevel === ALL || fLevel === level) && (fSubject === ALL || fSubject === subject);
export const countText = (n: number) => (n === 0 ? 'Ningún curso con esos filtros.' : n === 1 ? 'Mostrando 1 curso.' : `Mostrando ${n} cursos.`);
