/**
 * Datos de «Rivera & Ochoa», sitio de muestra (despacho contable y legal ficticio para PyMEs). Todo es
 * inventado: marca, socios, cédulas, honorarios, cifras, testimonios, teléfono y dirección. No se afirma
 * ninguna membresía en colegios o asociaciones, ni se citan leyes. Sin DOM ni Astro.
 */
export const BASE = '/es/muestras/rivera-ochoa';
export const SITE_NAME = 'Rivera & Ochoa';
/** Número de ejemplo (no atiende nadie). */
export const WHATSAPP = '5210000000000';
export const PHONE_TEXT = '00 0000 0000';
export const ADDRESS = { street: 'Calle Archivo 12, piso 3, Colonia Ficticia', city: 'Ciudad Ficticia', zip: '00000' };

export type IconKey = 'libro' | 'balanza' | 'nomina' | 'contrato' | 'edificio' | 'sello';

export interface Area {
  slug: string; name: string; text: string; who: string; fee: string; icon: IconKey; kind: 'contable' | 'legal';
}
export const areas: Area[] = [
  { slug: 'contabilidad', name: 'Contabilidad', icon: 'libro', kind: 'contable', text: 'Registro mensual, estados financieros y conciliaciones, con un cierre que se entiende sin ser contador.', who: 'Negocios que hoy llevan sus cuentas en hojas sueltas o con quien ya no responde.', fee: 'desde $2,800 MXN/mes + IVA' },
  { slug: 'fiscal', name: 'Fiscal', icon: 'sello', kind: 'contable', text: 'Declaraciones periódicas, revisión de comprobantes y orden documental para llegar tranquilo a cada fecha.', who: 'Personas físicas con actividad empresarial y empresas pequeñas.', fee: 'desde $1,900 MXN/mes + IVA' },
  { slug: 'nomina', name: 'Nómina y seguridad social', icon: 'nomina', kind: 'contable', text: 'Cálculo de nómina, altas y bajas, recibos y movimientos de seguridad social.', who: 'Equipos de 2 a 60 personas que quieren dejar de pelear con la nómina.', fee: 'desde $190 MXN por empleado/mes + IVA' },
  { slug: 'laboral', name: 'Laboral', icon: 'balanza', kind: 'legal', text: 'Contratos, reglamentos, terminaciones y acompañamiento cuando surge un conflicto con el personal.', who: 'Patrones que contratan por primera vez o que enfrentan una controversia.', fee: 'cotización por asunto' },
  { slug: 'corporativo', name: 'Corporativo', icon: 'edificio', kind: 'legal', text: 'Constitución de sociedades, actas, cambios de socios y libros corporativos al día.', who: 'Socios que abren, reorganizan o formalizan un negocio.', fee: 'desde $9,500 MXN por trámite + IVA' },
  { slug: 'contratos', name: 'Contratos y cumplimiento', icon: 'contrato', kind: 'legal', text: 'Contratos con clientes y proveedores, avisos de privacidad y revisión de documentos antes de firmar.', who: 'Empresas que firman seguido y quieren cláusulas claras.', fee: 'desde $3,500 MXN por documento + IVA' },
];

export interface Person {
  slug: string; name: string; role: string; focus: string; cedula: string; initials: string; bio: string;
}
/** Nombres inventados; cédulas «Ejemplo». Sin fotos: monogramas. */
export const team: Person[] = [
  { slug: 'adriana-rivera', name: 'Adriana Rivera Calvo', role: 'Socia fundadora · Contadora', focus: 'Fiscal y contabilidad', cedula: 'Cédula profesional 00000000 (Ejemplo)', initials: 'AR', bio: 'Lleva el área contable y fiscal. Le gusta que el cliente salga de la reunión sabiendo qué sigue.' },
  { slug: 'tomas-ochoa', name: 'Tomás Ochoa Beltrán', role: 'Socio fundador · Abogado', focus: 'Corporativo y contratos', cedula: 'Cédula profesional 00000001 (Ejemplo)', initials: 'TO', bio: 'Lleva el área legal. Escribe contratos que se pueden leer completos.' },
  { slug: 'elena-marquez', name: 'Elena Márquez Duarte', role: 'Gerente de nómina', focus: 'Nómina y seguridad social', cedula: 'Cédula profesional 00000002 (Ejemplo)', initials: 'EM', bio: 'Coordina los cierres quincenales y mensuales de nómina de todos los clientes.' },
  { slug: 'rodrigo-santillan', name: 'Rodrigo Santillán Pérez', role: 'Abogado asociado', focus: 'Laboral', cedula: 'Cédula profesional 00000003 (Ejemplo)', initials: 'RS', bio: 'Atiende consultas y asuntos laborales de patrones, desde el contrato hasta la terminación.' },
];

export const stats = [
  { n: '240', l: 'empresas atendidas (cifra de ejemplo)' },
  { n: '15', l: 'años de trayectoria (cifra de ejemplo)' },
  { n: '24 h', l: 'para responder tu primera consulta (cifra de ejemplo)' },
];

export const steps = [
  { name: 'Primera conversación', text: 'Nos cuentas cómo funciona tu negocio y qué te preocupa. Sin costo en esta demostración y sin compromiso.' },
  { name: 'Diagnóstico', text: 'Revisamos tu documentación y te decimos qué está en orden y qué falta, por escrito y sin tecnicismos.' },
  { name: 'Propuesta de honorarios', text: 'Una cotización con alcance claro: qué incluye, qué no y cada cuánto se revisa.' },
  { name: 'Trabajo mensual', text: 'Un contacto fijo, un calendario de fechas y un resumen mensual en lenguaje de negocio.' },
];

export const testimonials = [
  { who: 'Dueña de una cafetería (nombre ficticio)', text: 'Por fin sé cuánto gano de verdad cada mes. El resumen cabe en una hoja.' },
  { who: 'Director de una empresa de logística (nombre ficticio)', text: 'La nómina dejó de ser un dolor de cabeza el día 14 y el 29 de cada mes.' },
  { who: 'Socio de un estudio de diseño (nombre ficticio)', text: 'Nos ayudaron a poner por escrito el acuerdo entre socios antes de que hiciera falta.' },
];

export interface Article {
  slug: string; title: string; date: string; read: number; author: string; excerpt: string; body: string[];
}
/** Artículos de EJEMPLO: contenido general y atemporal; sin cifras, fechas límite ni citas de leyes. */
export const articles: Article[] = [
  {
    slug: 'orden-documental-antes-de-cerrar-el-mes',
    title: 'Cinco hábitos de orden documental que facilitan cada cierre',
    date: '2026-10-06', read: 4, author: 'adriana-rivera',
    excerpt: 'Un negocio ordenado no necesita más tiempo, sino costumbres pequeñas y constantes.',
    body: [
      'Un cierre mensual rápido casi nunca depende de la contabilidad: depende de que los papeles lleguen completos y a tiempo. Estos cinco hábitos son generales y sirven a cualquier negocio pequeño.',
      'Primero, guarda cada comprobante el mismo día en una sola carpeta, digital o física. Segundo, separa los gastos del negocio de los personales desde la cuenta bancaria. Tercero, anota una frase sobre cualquier gasto que no se explique solo, porque en tres meses nadie lo recordará.',
      'Cuarto, concilia el banco contra tus registros cada semana, aunque sea quince minutos. Quinto, elige un día fijo del mes para enviar todo a quien lleva tu contabilidad. Una fecha repetida evita las prisas.',
      'Este texto es un ejemplo del tipo de contenido que un despacho puede publicar en su blog. No es asesoría: cada negocio tiene condiciones distintas y conviene consultarlas con un profesional.',
    ],
  },
  {
    slug: 'primer-contrato-de-trabajo-preguntas',
    title: 'Antes de contratar a la primera persona: preguntas para pensar',
    date: '2026-10-20', read: 5, author: 'rodrigo-santillan',
    excerpt: 'Contratar es una decisión de negocio y también un compromiso por escrito.',
    body: [
      'Sumar a la primera persona al equipo cambia la forma de trabajar del negocio. Antes de hacerlo, vale la pena contestar con calma algunas preguntas generales.',
      '¿Qué tareas concretas tendrá esa persona y cómo sabrás que van bien? ¿Cuánto tiempo necesita y con qué horario? ¿Tienes presupuesto para sostener el puesto durante varios meses, no solo el primero? ¿Quién la guiará en sus primeras semanas?',
      'También conviene decidir cómo se documentará la relación: qué se pondrá por escrito, quién conserva cada copia y cómo se registrarán los cambios con el tiempo. Un papel claro protege a las dos partes.',
      'Cada caso es distinto y las reglas dependen de la actividad y del lugar. Este artículo es un ejemplo de contenido general, no sustituye la opinión de un abogado sobre tu situación.',
    ],
  },
  {
    slug: 'persona-fisica-o-sociedad-que-comparar',
    title: 'Persona física o sociedad: qué comparar antes de decidir',
    date: '2026-11-03', read: 5, author: 'tomas-ochoa',
    excerpt: 'No hay una forma única de operar un negocio. Estas son las preguntas que conviene hacerse.',
    body: [
      'Muchos negocios empiezan como una persona que vende o presta un servicio. Con el tiempo aparece la pregunta de si conviene formar una sociedad. No existe una respuesta universal; sí hay preguntas útiles.',
      '¿Hay más de una persona que pone dinero, trabajo o ideas? ¿Qué pasa si una de ellas quiere salirse? ¿Quieres separar el patrimonio personal del del negocio? ¿Tus clientes o proveedores te piden cierta forma jurídica? ¿Qué obligaciones administrativas estás dispuesto a sostener cada mes?',
      'Cada opción trae costos, trámites y responsabilidades distintas, y cambian con el tiempo. Antes de decidir, platica tu caso con un abogado y un contador que conozcan tu actividad.',
      'Este texto es un ejemplo de artículo introductorio para el blog de un despacho. No contiene recomendaciones específicas ni citas de la ley, a propósito.',
    ],
  },
];
export const articleBySlug = (slug: string) => articles.find((a) => a.slug === slug)!;
export const personBySlug = (slug: string) => team.find((p) => p.slug === slug)!;
export const dateEs = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  const meses = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  return `${d} de ${meses[m! - 1]} de ${y}`;
};

export const faq: { q: string; a: string }[] = [
  { q: '¿Rivera & Ochoa es un despacho real?', a: 'No. Es un sitio de muestra hecho por J. Muñoz Robles para enseñar cómo se vería el sitio de un despacho contable y legal. La marca, los socios, las cédulas, los honorarios, las cifras, los testimonios, el teléfono y la dirección son ficticios.' },
  { q: '¿Qué servicios ofrece el despacho de ejemplo?', a: 'Seis áreas: contabilidad, fiscal, nómina y seguridad social, laboral, corporativo, y contratos y cumplimiento. Cada una tiene honorarios de ejemplo que no son una oferta.' },
  { q: '¿La calculadora da asesoría fiscal?', a: 'No. Usa las tasas reales del RESICO de personas físicas (art. 113-E de la Ley del ISR, con su fecha de vigencia), pero es un cálculo de ejemplo y simplificado. Sirve para mostrar cómo funcionaría una calculadora en un sitio de despacho; para tu caso real consulta a un contador.' },
  { q: '¿Cómo se agenda una asesoría?', a: 'En la página de asesoría eliges área, modalidad, día y hora. En este sitio de muestra la agenda es una simulación: no agenda nada ni envía tus datos a ningún lado.' },
  { q: '¿Cuánto cuestan los honorarios?', a: 'Ejemplo: la contabilidad mensual empieza en $2,800 MXN + IVA y la nómina en $190 MXN por empleado + IVA. Son cifras inventadas; un despacho real cotiza según el tamaño del negocio y el alcance.' },
  { q: '¿Los artículos del blog son consejos?', a: 'No. Son tres textos de ejemplo, marcados como tales, con contenido general. No citan leyes ni dan recomendaciones específicas, porque las normas cambian y cada caso es distinto.' },
  { q: '¿Qué debe mostrar un despacho real sobre sus socios?', a: 'Nombre, formación y cédula profesional verificable, y solo las membresías que pueda comprobar. Aquí las cédulas son «Ejemplo» y no se afirma pertenencia a ningún colegio o asociación.' },
];

const id = (site: string, f: string) => `${site}${BASE}#${f}`;

export const firmJsonLd = (site: string) => {
  const common = {
    url: `${site}${BASE}`,
    telephone: '+520000000000',
    address: { '@type': 'PostalAddress', streetAddress: ADDRESS.street, addressLocality: ADDRESS.city, postalCode: ADDRESS.zip, addressCountry: 'MX' },
    areaServed: 'MX',
    openingHoursSpecification: [{ '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '09:00', closes: '18:00' }],
  };
  const catalog = (kind: Area['kind'], name: string) => ({
    '@type': 'OfferCatalog', name,
    itemListElement: areas.filter((a) => a.kind === kind).map((a) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: a.name, description: a.text } })),
  });
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'AccountingService', '@id': id(site, 'contable'), name: `${SITE_NAME} · Contabilidad`, description: 'Servicios contables y fiscales de un despacho ficticio. Sitio de muestra: no existe ni presta servicios.', ...common, hasOfferCatalog: catalog('contable', 'Servicios contables (ejemplo)'), employee: team.slice(0, 1).concat(team[2]!).map((p) => ({ '@type': 'Person', name: p.name, jobTitle: p.role })) },
      { '@type': 'LegalService', '@id': id(site, 'legal'), name: `${SITE_NAME} · Servicios legales`, description: 'Servicios legales para empresas de un despacho ficticio. Sitio de muestra: no existe ni presta servicios.', ...common, hasOfferCatalog: catalog('legal', 'Servicios legales (ejemplo)'), employee: [team[1]!, team[3]!].map((p) => ({ '@type': 'Person', name: p.name, jobTitle: p.role })) },
    ],
  };
};

export const faqJsonLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
});

export const blogJsonLd = (a: Article, site: string) => ({
  '@context': 'https://schema.org',
  '@type': 'BlogPosting',
  headline: `${a.title} (ejemplo)`,
  description: a.excerpt,
  datePublished: a.date,
  dateModified: a.date,
  inLanguage: 'es-MX',
  mainEntityOfPage: `${site}${BASE}/blog/${a.slug}`,
  author: { '@type': 'Person', name: personBySlug(a.author).name },
  publisher: { '@type': 'Organization', name: SITE_NAME },
  isPartOf: { '@type': 'Blog', name: `Blog de ${SITE_NAME} (ejemplo)`, url: `${site}${BASE}/blog` },
});

export const llmsTxt = (site: string) => `# ${SITE_NAME}
> EJEMPLO: sitio de muestra de J. Muñoz Robles. ${SITE_NAME} es un despacho contable y legal ficticio para PyMEs. No existe ni presta servicios; sirve para enseñar qué contiene un llms.txt. Socios, cédulas, honorarios, cifras y testimonios son inventados.

## Qué es
- Seis áreas de práctica de ejemplo: ${areas.map((a) => a.name).join(', ')}.
- Equipo ficticio de ${team.length} personas, con cédulas marcadas «Ejemplo» y sin afirmar membresías en colegios o asociaciones.
- Calculadora de ejemplo (ISR mensual con las tasas reales del RESICO de personas físicas, art. 113-E LISR, vigencia indicada en la página; e IVA trasladado contra acreditable): es de ejemplo y NO es asesoría fiscal.
- Blog con ${articles.length} artículos de ejemplo, de contenido general.
- Agenda de asesoría simulada: no envía datos.

## Páginas
- [Inicio](${site}${BASE}): áreas, equipo, proceso, testimonios de ejemplo y preguntas frecuentes.
- [Calculadora](${site}${BASE}/calculadora): cálculo de ejemplo con tasas del RESICO, no es asesoría fiscal.
- [Blog](${site}${BASE}/blog): artículos de ejemplo.
- [Asesoría (simulada)](${site}${BASE}/asesoria): área, modalidad, día y hora.

## Datos estructurados
- AccountingService, LegalService y FAQPage (JSON-LD, schema.org) en el inicio; BlogPosting en cada artículo.

## Preguntas frecuentes
${faq.map((f) => `- ${f.q} ${f.a}`).join('\n')}
`;
