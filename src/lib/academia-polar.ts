/**
 * Datos de «Academia Polar», sitio de muestra (academia ficticia de cursos y regularización). Todo es
 * inventado: marca, profesores, colegiaturas, cifras, testimonios, teléfono y dirección. No se afirma
 * incorporación a la SEP ni validez oficial, ni se prometen resultados. Sin DOM ni Astro.
 */
export const BASE = '/es/muestras/academia-polar';
export const SITE_NAME = 'Academia Polar';
/** Número de ejemplo (no atiende nadie). */
export const WHATSAPP = '5210000000000';
export const PHONE_TEXT = '00 0000 0000';
export const ADDRESS = { street: 'Avenida Aurora 45, planta alta, Colonia Ficticia', city: 'Ciudad Ficticia', zip: '00000' };

export type Level = 'primaria' | 'secundaria' | 'preparatoria';
export type Subject = 'matematicas' | 'fisica' | 'quimica' | 'ingles' | 'ingreso';

export const levels: { key: Level; name: string; ages: string }[] = [
  { key: 'primaria', name: 'Primaria', ages: '6 a 12 años' },
  { key: 'secundaria', name: 'Secundaria', ages: '12 a 15 años' },
  { key: 'preparatoria', name: 'Preparatoria', ages: '15 a 18 años' },
];
export const subjects: { key: Subject; name: string }[] = [
  { key: 'matematicas', name: 'Matemáticas' },
  { key: 'fisica', name: 'Física' },
  { key: 'quimica', name: 'Química' },
  { key: 'ingles', name: 'Inglés' },
  { key: 'ingreso', name: 'Examen de ingreso' },
];
export const levelName = (k: Level) => levels.find((l) => l.key === k)!.name;
export const subjectName = (k: Subject) => subjects.find((s) => s.key === k)!.name;

export interface Course {
  slug: string; name: string; subject: Subject; level: Level; text: string; topics: string[]; weeks: number; teacher: string; fee: string;
}
/** Colegiaturas de EJEMPLO. */
export const courses: Course[] = [
  { slug: 'mate-primaria', name: 'Matemáticas para primaria', subject: 'matematicas', level: 'primaria', teacher: 'valeria-cordero', weeks: 12, fee: '$980 MXN/mes',
    text: 'Fracciones, multiplicación y problemas con palabras, practicados con juegos y material para manipular.', topics: ['Multiplicación y división', 'Fracciones y decimales', 'Problemas con palabras'] },
  { slug: 'mate-secundaria', name: 'Regularización de matemáticas · secundaria', subject: 'matematicas', level: 'secundaria', teacher: 'valeria-cordero', weeks: 14, fee: '$1,150 MXN/mes',
    text: 'Álgebra básica, proporcionalidad y geometría, repasando desde lo que cuesta trabajo y avanzando paso a paso.', topics: ['Álgebra básica', 'Proporcionalidad', 'Geometría y áreas'] },
  { slug: 'mate-preparatoria', name: 'Regularización de matemáticas · preparatoria', subject: 'matematicas', level: 'preparatoria', teacher: 'valeria-cordero', weeks: 16, fee: '$1,290 MXN/mes',
    text: 'Funciones, ecuaciones y una introducción al cálculo, con ejercicios resueltos en clase y práctica guiada.', topics: ['Funciones y gráficas', 'Ecuaciones y sistemas', 'Introducción al cálculo'] },
  { slug: 'fisica-secundaria', name: 'Física para secundaria', subject: 'fisica', level: 'secundaria', teacher: 'ivan-najera', weeks: 12, fee: '$1,150 MXN/mes',
    text: 'Movimiento, fuerzas y energía a partir de experimentos sencillos y preguntas del día a día.', topics: ['Movimiento y velocidad', 'Fuerzas', 'Energía'] },
  { slug: 'fisica-preparatoria', name: 'Regularización de física · preparatoria', subject: 'fisica', level: 'preparatoria', teacher: 'ivan-najera', weeks: 16, fee: '$1,290 MXN/mes',
    text: 'Cinemática, dinámica y electricidad, con problemas resueltos en voz alta para entender el porqué de cada paso.', topics: ['Cinemática', 'Dinámica', 'Electricidad básica'] },
  { slug: 'quimica-secundaria', name: 'Química para secundaria', subject: 'quimica', level: 'secundaria', teacher: 'ivan-najera', weeks: 12, fee: '$1,150 MXN/mes',
    text: 'Materia, mezclas y tabla periódica con demostraciones seguras y mucha pregunta en el aire.', topics: ['Materia y mezclas', 'Tabla periódica', 'Cambios químicos'] },
  { slug: 'quimica-preparatoria', name: 'Regularización de química · preparatoria', subject: 'quimica', level: 'preparatoria', teacher: 'ivan-najera', weeks: 16, fee: '$1,290 MXN/mes',
    text: 'Estequiometría, enlaces y disoluciones: del concepto al ejercicio, sin memorizar fórmulas a ciegas.', topics: ['Estequiometría', 'Enlaces químicos', 'Disoluciones'] },
  { slug: 'ingles-primaria', name: 'Inglés para primaria', subject: 'ingles', level: 'primaria', teacher: 'camila-soto', weeks: 12, fee: '$980 MXN/mes',
    text: 'Vocabulario, canciones y conversación corta para perder la pena de hablar.', topics: ['Vocabulario cotidiano', 'Conversación corta', 'Lectura con imágenes'] },
  { slug: 'ingles-secundaria', name: 'Inglés para secundaria', subject: 'ingles', level: 'secundaria', teacher: 'camila-soto', weeks: 14, fee: '$1,150 MXN/mes',
    text: 'Gramática útil, lectura y expresión oral, con proyectos pequeños en equipo.', topics: ['Tiempos verbales', 'Lectura', 'Expresión oral'] },
  { slug: 'ingles-preparatoria', name: 'Inglés para preparatoria', subject: 'ingles', level: 'preparatoria', teacher: 'camila-soto', weeks: 16, fee: '$1,290 MXN/mes',
    text: 'Comprensión de lectura, escritura de párrafos y conversación, a un ritmo que se adapta al grupo.', topics: ['Comprensión de lectura', 'Escritura', 'Conversación'] },
  { slug: 'ingreso-prepa', name: 'Preparación para examen de ingreso a preparatoria', subject: 'ingreso', level: 'secundaria', teacher: 'mateo-lara', weeks: 10, fee: '$1,350 MXN/mes',
    text: 'Repaso de matemáticas, español y razonamiento, con simulacros de ejemplo para conocer el formato.', topics: ['Matemáticas y español', 'Razonamiento', 'Simulacros y estrategias'] },
  { slug: 'ingreso-universidad', name: 'Preparación para examen de ingreso a universidad', subject: 'ingreso', level: 'preparatoria', teacher: 'mateo-lara', weeks: 12, fee: '$1,490 MXN/mes',
    text: 'Repaso por áreas, manejo del tiempo y simulacros de ejemplo, con retroalimentación por escrito.', topics: ['Repaso por áreas', 'Manejo del tiempo', 'Simulacros y retroalimentación'] },
];
export const courseBySlug = (slug: string) => courses.find((c) => c.slug === slug)!;

export interface Teacher { slug: string; name: string; role: string; bio: string; skin: string; hair: string; shirt: string; style: 'corto' | 'largo' | 'rizo' | 'gorra' }
/** Nombres inventados; sin fotos, avatares ilustrados. */
export const teachers: Teacher[] = [
  { slug: 'valeria-cordero', name: 'Valeria Cordero', role: 'Matemáticas', bio: 'Explica con dibujos en el pizarrón y no avanza hasta que todos se ríen del mismo chiste de fracciones.', skin: '#c68863', hair: '#2b1b17', shirt: '#5b2ee0', style: 'largo' },
  { slug: 'ivan-najera', name: 'Iván Nájera', role: 'Física y química', bio: 'Trae al salón vasos, resortes y cosas que se derriten. Cree que se entiende mejor lo que se toca.', skin: '#e0ac86', hair: '#4a2f1d', shirt: '#0a7a76', style: 'rizo' },
  { slug: 'camila-soto', name: 'Camila Soto', role: 'Inglés', bio: 'Hace que el grupo hable desde la primera clase, aunque sea con tres palabras y muchas señas.', skin: '#8d5a3b', hair: '#171012', shirt: '#d11a5a', style: 'corto' },
  { slug: 'mateo-lara', name: 'Mateo Lara', role: 'Preparación para exámenes de ingreso', bio: 'Enseña a leer las preguntas, a repartir el tiempo y a no regalar puntos por nervios.', skin: '#f0c7a0', hair: '#7a4a1f', shirt: '#b8470a', style: 'gorra' },
];
export const teacherBySlug = (slug: string) => teachers.find((t) => t.slug === slug)!;

/** Grupos con fecha de inicio (de ejemplo). `days`: 1 = lunes … 6 = sábado; la fecha de inicio cae en uno de ellos. */
export interface Group { id: string; course: string; start: string; days: number[]; time: string; mode: 'Presencial' | 'En línea' }
export const groups: Group[] = [
  { id: 'g01', course: 'mate-primaria', start: '2027-01-11', days: [1, 3], time: '16:00 a 17:00', mode: 'Presencial' },
  { id: 'g02', course: 'ingles-primaria', start: '2027-01-12', days: [2, 4], time: '16:00 a 17:00', mode: 'Presencial' },
  { id: 'g03', course: 'mate-secundaria', start: '2027-01-11', days: [1, 3], time: '17:15 a 18:45', mode: 'Presencial' },
  { id: 'g04', course: 'mate-secundaria', start: '2027-01-16', days: [6], time: '10:00 a 12:00', mode: 'Presencial' },
  { id: 'g05', course: 'fisica-secundaria', start: '2027-01-12', days: [2, 4], time: '17:15 a 18:45', mode: 'En línea' },
  { id: 'g06', course: 'quimica-secundaria', start: '2027-01-13', days: [3, 5], time: '17:15 a 18:45', mode: 'Presencial' },
  { id: 'g07', course: 'ingles-secundaria', start: '2027-01-18', days: [1, 3], time: '16:00 a 17:30', mode: 'En línea' },
  { id: 'g08', course: 'ingreso-prepa', start: '2027-01-18', days: [1, 3, 5], time: '17:00 a 18:30', mode: 'Presencial' },
  { id: 'g09', course: 'mate-preparatoria', start: '2027-01-19', days: [2, 4], time: '18:00 a 19:30', mode: 'Presencial' },
  { id: 'g10', course: 'fisica-preparatoria', start: '2027-01-20', days: [3, 5], time: '18:00 a 19:30', mode: 'En línea' },
  { id: 'g11', course: 'quimica-preparatoria', start: '2027-01-23', days: [6], time: '12:15 a 14:15', mode: 'Presencial' },
  { id: 'g12', course: 'ingles-preparatoria', start: '2027-01-25', days: [1, 3], time: '18:00 a 19:30', mode: 'En línea' },
  { id: 'g13', course: 'ingreso-universidad', start: '2027-01-30', days: [6], time: '09:00 a 12:00', mode: 'Presencial' },
  { id: 'g14', course: 'ingreso-universidad', start: '2027-02-02', days: [2, 4], time: '19:00 a 20:30', mode: 'En línea' },
  { id: 'g15', course: 'ingles-primaria', start: '2027-02-06', days: [6], time: '10:00 a 11:00', mode: 'Presencial' },
  { id: 'g16', course: 'mate-preparatoria', start: '2027-02-08', days: [1, 3], time: '19:45 a 21:15', mode: 'En línea' },
];
const WD = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
export const daysText = (days: number[]) => {
  const n = days.map((d) => WD[d]!);
  return n.length === 1 ? `${n[0]}s` : `${n.slice(0, -1).join(', ')} y ${n[n.length - 1]}`;
};
export const groupLabel = (g: Group) => `${daysText(g.days)} · ${g.time} h · ${g.mode}`;
export const groupsOf = (course: string) => groups.filter((g) => g.course === course);

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const dateEs = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return `${d} de ${MESES[m! - 1]} de ${y}`; };
export const dayMonth = (iso: string) => { const [, m, d] = iso.split('-').map(Number); return { d: String(d), m: MESES[m! - 1]!.slice(0, 3).toUpperCase() }; };
export const monthName = (iso: string) => { const [y, m] = iso.split('-').map(Number); return `${MESES[m! - 1]} de ${y}`; };

export const stats = [
  { n: '480', l: 'alumnos por ciclo (cifra de ejemplo)' },
  { n: '10', l: 'alumnos como máximo por grupo (cifra de ejemplo)' },
  { n: '88 %', l: 'de familias que recomiendan la academia (cifra de ejemplo)' },
];

export const testimonials = [
  { who: 'Mamá de un alumno de secundaria (nombre ficticio)', text: 'Mi hijo dejó de decir «las mates no son para mí». Sigue practicando, pero ya no se bloquea.' },
  { who: 'Papá de una alumna de primaria (nombre ficticio)', text: 'Mi hija llega contando qué inventó la maestra Camila. Eso, para el inglés, ya es mucho.' },
  { who: 'Tutora de un alumno de preparatoria (nombre ficticio)', text: 'Los simulacros le quitaron un poco el miedo al examen. Nos explicaron qué fallaba y cómo repasar.' },
];

export const faq: { q: string; a: string }[] = [
  { q: '¿Academia Polar es una escuela real?', a: 'No. Es un sitio de muestra hecho por J. Muñoz Robles para enseñar cómo se vería el sitio de una academia de cursos y regularización. La marca, los profesores, las colegiaturas, las cifras, los testimonios, el teléfono y la dirección son ficticios.' },
  { q: '¿Los cursos tienen validez oficial o están incorporados a la SEP?', a: 'En este sitio de muestra no se afirma incorporación a la SEP ni validez oficial. Los cursos son de regularización y preparación: acompañan lo que se ve en la escuela y no lo sustituyen. Una academia real debe decir con claridad su situación y no confundir a las familias.' },
  { q: '¿Qué niveles y materias ofrece la academia de ejemplo?', a: 'Primaria, secundaria y preparatoria, con matemáticas, física, química, inglés y preparación para examen de ingreso. No todos los cursos existen en todos los niveles.' },
  { q: '¿Cómo sé qué curso necesita mi hijo o hija?', a: 'En una academia real conviene empezar con una conversación y una revisión breve de cuadernos o calificaciones. Aquí el formulario de inscripción es una simulación: eliges nivel, curso y horario, y no se envía nada.' },
  { q: '¿De cuántos alumnos son los grupos?', a: 'Ejemplo: máximo 10 alumnos por grupo. Es una cifra inventada para mostrar qué suelen preguntar las familias.' },
  { q: '¿Garantizan que mi hijo o hija pase la materia o el examen?', a: 'No. Ninguna academia puede garantizar resultados: dependen del esfuerzo, la constancia y muchos factores más. Lo que sí se puede ofrecer es explicación clara, práctica guiada y comunicación con la familia.' },
  { q: '¿Cuánto cuestan los cursos?', a: 'Ejemplo: de $980 MXN a $1,490 MXN al mes según nivel y materia. Son cifras inventadas y no constituyen una oferta.' },
  { q: '¿Cómo me entero de cómo va mi hijo o hija?', a: 'Ejemplo: un resumen breve por escrito cada mes y una reunión con la familia cuando se necesite. En esta demostración no se envía ningún mensaje.' },
];

const id = (site: string, f: string) => `${site}${BASE}#${f}`;

export const orgJsonLd = (site: string) => ({
  '@context': 'https://schema.org',
  '@type': 'EducationalOrganization',
  '@id': id(site, 'org'),
  name: SITE_NAME,
  description: 'Academia ficticia de cursos y regularización para primaria, secundaria y preparatoria. Sitio de muestra: no existe ni imparte cursos.',
  url: `${site}${BASE}`,
  telephone: '+520000000000',
  address: { '@type': 'PostalAddress', streetAddress: ADDRESS.street, addressLocality: ADDRESS.city, postalCode: ADDRESS.zip, addressCountry: 'MX' },
  areaServed: 'MX',
  openingHoursSpecification: [{ '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], opens: '09:00', closes: '20:00' }],
  employee: teachers.map((t) => ({ '@type': 'Person', name: t.name, jobTitle: `Profesor de ${t.role.toLowerCase()}` })),
});

export const courseJsonLd = (c: Course, site: string) => ({
  '@type': 'Course',
  '@id': id(site, c.slug),
  name: c.name,
  description: `${c.text} Curso de ejemplo de un sitio de muestra: no se imparte.`,
  educationalLevel: levelName(c.level),
  inLanguage: c.subject === 'ingles' ? ['es-MX', 'en'] : 'es-MX',
  teaches: c.topics,
  provider: { '@type': 'EducationalOrganization', '@id': id(site, 'org'), name: SITE_NAME },
  hasCourseInstance: groupsOf(c.slug).map((g) => ({
    '@type': 'CourseInstance',
    courseMode: g.mode === 'En línea' ? 'online' : 'onsite',
    startDate: g.start,
    courseSchedule: { '@type': 'Schedule', repeatFrequency: 'P1W', byDay: g.days.map((d) => ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][d]), repeatCount: c.weeks },
    instructor: { '@type': 'Person', name: teacherBySlug(c.teacher).name },
  })),
});
export const coursesJsonLd = (site: string) => ({
  '@context': 'https://schema.org',
  '@graph': [{ '@type': 'EducationalOrganization', '@id': id(site, 'org'), name: SITE_NAME, url: `${site}${BASE}` }, ...courses.map((c) => courseJsonLd(c, site))],
});

export const faqJsonLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
});

export const llmsTxt = (site: string) => `# ${SITE_NAME}
> EJEMPLO: sitio de muestra de J. Muñoz Robles. ${SITE_NAME} es una academia ficticia de cursos y regularización. No existe ni imparte cursos; sirve para enseñar qué contiene un llms.txt. Profesores, colegiaturas, cifras y testimonios son inventados. No se afirma incorporación a la SEP ni validez oficial, ni se prometen resultados.

## Qué es
- ${courses.length} cursos de ejemplo para primaria, secundaria y preparatoria: ${subjects.map((s) => s.name).join(', ')}.
- ${teachers.length} profesores ficticios con avatares ilustrados (sin fotos).
- Calendario de ${groups.length} grupos con fecha de inicio de ejemplo.
- Inscripción simulada: no envía ni guarda datos.

## Páginas
- [Inicio](${site}${BASE}): cursos, profesores, calendario, testimonios de ejemplo y preguntas frecuentes.
- [Cursos](${site}${BASE}/cursos): oferta con filtro por nivel y materia.
- [Inscripción (simulada)](${site}${BASE}/inscripcion): alumno, nivel, curso y horario.

## Datos estructurados
- EducationalOrganization y FAQPage (JSON-LD, schema.org) en el inicio; Course con CourseInstance por curso en /cursos.

## Preguntas frecuentes
${faq.map((f) => `- ${f.q} ${f.a}`).join('\n')}
`;
