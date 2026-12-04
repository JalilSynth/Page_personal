/**
 * Datos de «Grupo Basalto», sitio de muestra (constructora y desarrolladora ficticia). Todo es inventado:
 * marca, obras, clientes, cifras, precios, certificaciones, teléfono y dirección. No hay logos ni nombres
 * de certificadoras reales, y no se afirma que la empresa posea ninguna certificación. Sin DOM ni Astro.
 */
import { RATE, type WorkType } from './grupo-basalto-logic';

export const BASE = '/es/muestras/grupo-basalto';
export const SITE_NAME = 'Grupo Basalto';
/** Número de ejemplo (no atiende nadie). */
export const WHATSAPP = '5210000000000';
export const PHONE_TEXT = '00 0000 0000';
export const ADDRESS = { street: 'Avenida Cantera 100, Parque Industrial Ficticio', city: 'Ciudad Ficticia', zip: '00000' };

export const types: Record<WorkType, string> = { residencial: 'Residencial', comercial: 'Comercial', industrial: 'Industrial' };
export type Status = 'entregado' | 'en-obra' | 'en-proyecto';
export const statuses: Record<Status, string> = { entregado: 'Entregado', 'en-obra': 'En obra', 'en-proyecto': 'En proyecto' };
export type Kind = 'torre' | 'casas' | 'plaza' | 'nave' | 'oficinas' | 'lofts';

export interface Project {
  slug: string; name: string; type: WorkType; status: Status; year: number; kind: Kind;
  /** m² de construcción (cifra de ejemplo). */
  m2: number; levels: number; months: number; client: string; place: string; blurb: string; scope: string[];
}

export const projects: Project[] = [
  { slug: 'torre-sauce', name: 'Torre Sauce', type: 'residencial', status: 'entregado', year: 2023, kind: 'torre', m2: 18400, levels: 14, months: 26, client: 'Inmobiliaria Sauce Viejo (ficticia)', place: 'Zona norte de Ciudad Ficticia', blurb: 'Torre de 96 departamentos con estacionamiento semienterrado y terraza común en azotea.', scope: ['Cimentación profunda y estructura de concreto', 'Fachada ventilada de tablero de concreto', 'Instalaciones y acabados de departamentos', 'Áreas comunes y azotea'] },
  { slug: 'residencial-almendros', name: 'Residencial Los Almendros', type: 'residencial', status: 'en-obra', year: 2025, kind: 'casas', m2: 9600, levels: 3, months: 22, client: 'Desarrollos Almendral (ficticia)', place: 'Poniente de Ciudad Ficticia', blurb: 'Conjunto de 48 casas en tres etapas, con calles internas, áreas verdes y caseta de acceso.', scope: ['Urbanización y servicios del conjunto', 'Construcción de 48 casas por etapas', 'Áreas verdes y mobiliario', 'Caseta y barda perimetral'] },
  { slug: 'casas-cantera', name: 'Casas Cantera', type: 'residencial', status: 'entregado', year: 2021, kind: 'casas', m2: 3200, levels: 2, months: 14, client: 'Familia Ortiz Valdés (ficticia)', place: 'Colonia Ladrillera, Ciudad Ficticia', blurb: 'Seis casas en hilera con muros de concreto aparente y patios interiores.', scope: ['Muros de carga de concreto aparente', 'Patios interiores y azoteas verdes', 'Instalaciones ocultas en muros', 'Entrega con manual de uso y mantenimiento'] },
  { slug: 'lofts-estacion', name: 'Lofts Estación', type: 'residencial', status: 'en-proyecto', year: 2026, kind: 'lofts', m2: 6800, levels: 6, months: 18, client: 'Estación Vivienda (ficticia)', place: 'Centro de Ciudad Ficticia', blurb: 'Reconversión de una antigua bodega en 32 lofts con doble altura y estructura de acero a la vista.', scope: ['Levantamiento y diagnóstico del inmueble', 'Refuerzo estructural y nueva cubierta', 'Lofts con doble altura', 'Planta baja comercial'] },
  { slug: 'plaza-mirador', name: 'Plaza Mirador', type: 'comercial', status: 'entregado', year: 2022, kind: 'plaza', m2: 7200, levels: 2, months: 16, client: 'Grupo Comercial Mirador (ficticio)', place: 'Libramiento sur, Ciudad Ficticia', blurb: 'Plaza abierta de 24 locales con andador cubierto, estacionamiento y fachada continua.', scope: ['Estructura metálica y losas', 'Andador cubierto y fachada continua', 'Instalaciones por local', 'Estacionamiento y señalización'] },
  { slug: 'cielo-norte', name: 'Corporativo Cielo Norte', type: 'comercial', status: 'en-obra', year: 2025, kind: 'oficinas', m2: 12600, levels: 9, months: 24, client: 'Cielo Norte Holding (ficticio)', place: 'Corredor financiero de Ciudad Ficticia', blurb: 'Edificio de oficinas de nueve niveles con fachada de vidrio y núcleo de concreto.', scope: ['Núcleo de concreto y entrepisos', 'Fachada de muro cortina', 'Instalaciones especiales', 'Obra exterior y vialidades'] },
  { slug: 'mercado-tres-cruces', name: 'Mercado Tres Cruces', type: 'comercial', status: 'entregado', year: 2023, kind: 'plaza', m2: 4100, levels: 1, months: 11, client: 'Asociación de Locatarios Tres Cruces (ficticia)', place: 'Barrio Tres Cruces, Ciudad Ficticia', blurb: 'Mercado cubierto con 60 puestos, ventilación cruzada y patio de comidas.', scope: ['Cubierta ligera con ventilación cruzada', 'Puestos modulares', 'Patio de comidas y sanitarios', 'Instalaciones de agua y drenaje'] },
  { slug: 'centro-logistico-pedregal', name: 'Centro Logístico Pedregal', type: 'industrial', status: 'entregado', year: 2024, kind: 'nave', m2: 22000, levels: 1, months: 13, client: 'Pedregal Logística (ficticia)', place: 'Parque Industrial Ficticio', blurb: 'Nave de 22,000 m² con 18 andenes, patio de maniobras y oficinas administrativas.', scope: ['Piso industrial de alta resistencia', 'Estructura metálica y cubierta', '18 andenes con niveladores', 'Patio de maniobras y oficinas'] },
  { slug: 'planta-ferrum', name: 'Planta Ferrum', type: 'industrial', status: 'en-obra', year: 2025, kind: 'nave', m2: 15500, levels: 1, months: 15, client: 'Ferrum Componentes (ficticia)', place: 'Parque Industrial Ficticio, etapa II', blurb: 'Nave de manufactura con puente grúa, cimentación para maquinaria y subestación eléctrica.', scope: ['Cimentación para maquinaria pesada', 'Nave con puente grúa', 'Subestación eléctrica', 'Oficinas y comedor'] },
  { slug: 'bodegas-arroyo-seco', name: 'Bodegas Arroyo Seco', type: 'industrial', status: 'entregado', year: 2020, kind: 'nave', m2: 8800, levels: 1, months: 9, client: 'Arroyo Seco Almacenes (ficticia)', place: 'Carretera norte, Ciudad Ficticia', blurb: 'Cuatro bodegas modulares con andén compartido y posibilidad de ampliarse.', scope: ['Bodegas modulares con muro divisorio', 'Andén compartido', 'Instalación contra incendio', 'Urbanización y bardas'] },
];

export const yearsOf = () => [...new Set(projects.map((p) => p.year))].sort((a, b) => b - a);
export const projectBySlug = (slug: string) => projects.find((p) => p.slug === slug)!;
export const featured = ['torre-sauce', 'cielo-norte', 'centro-logistico-pedregal'].map(projectBySlug);
export const m2f = (n: number) => `${n.toLocaleString('es-MX')} m²`;

export const services = [
  { id: 'residencial', name: 'Construcción residencial', text: 'Casas, conjuntos y torres de departamentos, de la cimentación a la entrega con manual de uso.' },
  { id: 'comercial', name: 'Construcción comercial', text: 'Plazas, oficinas y mercados, con fechas de apertura que se planean desde el primer día.' },
  { id: 'industrial', name: 'Naves e industria', text: 'Naves, bodegas y plantas con piso industrial, estructura metálica y servicios para maquinaria.' },
  { id: 'gerencia', name: 'Gerencia de obra', text: 'Supervisión, control de costos y programa de obra cuando el proyecto lo construye otra empresa.' },
];

export const steps = [
  { name: 'Visita y alcance', text: 'Conocemos el terreno o el inmueble y aterrizamos qué necesitas, para qué fecha y con qué presupuesto de referencia.' },
  { name: 'Anteproyecto y presupuesto', text: 'Planos de partida, volúmenes y un presupuesto por partidas que puedes revisar renglón por renglón.' },
  { name: 'Contrato y permisos', text: 'Programa de obra, calendario de pagos y trámites. Cada cambio de alcance se acuerda por escrito antes de ejecutarse.' },
  { name: 'Obra con bitácora', text: 'Residente en sitio, reporte semanal con fotos y avance contra el programa, y una persona que contesta tus llamadas.' },
  { name: 'Entrega y seguimiento', text: 'Recorrido de entrega con lista de pendientes, planos finales y una revisión pasados los primeros meses de uso.' },
];

/** Marcadas «Ejemplo»: no se afirma que exista ninguna certificación ni se nombra a ninguna certificadora. */
export const quality = [
  { name: 'Sistema de gestión de calidad', tag: 'Certificación de ejemplo', text: 'Aquí iría la constancia vigente de calidad, con folio y entidad que la emite.' },
  { name: 'Seguridad y salud en obra', tag: 'Certificación de ejemplo', text: 'Describe los procedimientos de seguridad del personal; en un sitio real se enlazan las constancias.' },
  { name: 'Gestión ambiental', tag: 'Certificación de ejemplo', text: 'Manejo de residuos y agua en obra. En un sitio real se muestra solo lo que la empresa puede comprobar.' },
  { name: 'Capacitación del personal', tag: 'Certificación de ejemplo', text: 'Cursos y constancias del equipo de obra, con vigencia visible.' },
];

export const prices = (Object.keys(RATE) as WorkType[]).map((t) => ({ type: t, name: types[t], rate: RATE[t] }));

export const faq: { q: string; a: string }[] = [
  { q: '¿Grupo Basalto es una constructora real?', a: 'No. Es un sitio de muestra hecho por J. Muñoz Robles para enseñar cómo se vería el sitio de una constructora. La marca, las obras, los clientes, las cifras, los precios, las certificaciones, el teléfono y la dirección son ficticios.' },
  { q: '¿Cómo pido una cotización?', a: 'En la página de cotización eliges tipo de obra, metros cuadrados, ubicación y plazo. En este sitio de muestra el formulario es una simulación: calcula un rango de ejemplo en tu navegador y no envía tus datos a ningún lado.' },
  { q: '¿Cuánto cuesta construir por metro cuadrado?', a: 'Ejemplo: desde $9,800 MXN por m² en naves industriales, $14,500 MXN en vivienda y $17,000 MXN en obra comercial, más IVA. Son tarifas inventadas; el costo real depende del terreno, el diseño, los acabados y la fecha.' },
  { q: '¿Cuánto tarda una obra?', a: 'Depende del tamaño y del alcance. En los proyectos de ejemplo van de 9 meses para unas bodegas a 26 meses para una torre de 14 niveles. El programa de obra se acuerda antes de firmar.' },
  { q: '¿Cómo se informa el avance durante la obra?', a: 'En el proceso de ejemplo hay residente en sitio, reporte semanal con fotos y avance contra el programa. Cada empresa define su propia forma de reportar; esto es solo una muestra.' },
  { q: '¿Tienen certificaciones?', a: 'Grupo Basalto no existe, así que no posee ninguna. Las tarjetas de calidad están marcadas «Certificación de ejemplo» y muestran dónde irían las constancias de una empresa real. Nunca se deben mostrar certificaciones que no se puedan comprobar.' },
  { q: '¿Atienden obras fuera de la ciudad?', a: 'En esta muestra, sí en teoría: el formulario pide la ubicación para valorar traslados. Es información de ejemplo.' },
];

export const testimonials = [
  { who: 'Arq. Sandra (nombre ficticio)', text: 'El presupuesto venía desglosado por partidas y nunca nos sorprendieron con cargos nuevos a media obra.' },
  { who: 'Marcos, director de operaciones (nombre ficticio)', text: 'Entregaron la nave en la fecha del programa. El reporte semanal con fotos nos ahorró varias visitas.' },
  { who: 'Familia Rangel (nombre ficticio)', text: 'Teníamos una persona a quien llamar y siempre contestaba. Al entregar nos dieron planos y manual.' },
];

export const stats = [
  { n: '120,000', l: 'm² construidos (cifra de ejemplo)' },
  { n: '18', l: 'años de trayectoria (cifra de ejemplo)' },
  { n: '64', l: 'proyectos entregados (cifra de ejemplo)' },
];

const id = (site: string, f: string) => `${site}${BASE}#${f}`;

export const contractorJsonLd = (site: string) => ({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'GeneralContractor',
      '@id': id(site, 'empresa'),
      name: SITE_NAME,
      url: `${site}${BASE}`,
      description: 'Constructora y desarrolladora ficticia. Sitio de muestra: no existe ni construye obras.',
      telephone: '+520000000000',
      address: { '@type': 'PostalAddress', streetAddress: ADDRESS.street, addressLocality: ADDRESS.city, postalCode: ADDRESS.zip, addressCountry: 'MX' },
      areaServed: 'MX',
      knowsAbout: ['Construcción residencial', 'Construcción comercial', 'Naves industriales', 'Gerencia de obra'],
      openingHoursSpecification: [{ '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '08:00', closes: '18:00' }],
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'Servicios de construcción (ejemplo)',
        itemListElement: services.map((s) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: s.name, description: s.text } })),
      },
    },
  ],
});

export const faqJsonLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
});

export const projectJsonLd = (p: Project, site: string) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: SITE_NAME, item: `${site}${BASE}` },
    { '@type': 'ListItem', position: 2, name: 'Proyectos', item: `${site}${BASE}/proyectos` },
    { '@type': 'ListItem', position: 3, name: p.name, item: `${site}${BASE}/proyectos/${p.slug}` },
  ],
});

export const llmsTxt = (site: string) => `# ${SITE_NAME}
> EJEMPLO: sitio de muestra de J. Muñoz Robles. ${SITE_NAME} es una constructora y desarrolladora ficticia. No existe ni construye obras; sirve para enseñar qué contiene un llms.txt. Obras, clientes, cifras, precios y certificaciones son inventados.

## Qué es
- Cuatro servicios de ejemplo: ${services.map((s) => s.name).join(', ')}.
- Portafolio de ${projects.length} proyectos ficticios, filtrable por tipo (residencial, comercial, industrial), estado y año.
- Proceso en cinco pasos, de la visita a la entrega.
- Tarjetas de calidad marcadas «Certificación de ejemplo»: la empresa no posee ninguna certificación.
- Cotización simulada: calcula un rango de ejemplo y no envía datos.

## Páginas
- [Inicio](${site}${BASE}): servicios, proyectos destacados, proceso, calidad y preguntas frecuentes.
- [Proyectos](${site}${BASE}/proyectos): portafolio con filtros.
- [Cotización (simulada)](${site}${BASE}/cotizacion): tipo de obra, m², ubicación y plazo.

## Datos estructurados
- GeneralContractor y FAQPage (JSON-LD, schema.org) en el inicio; BreadcrumbList en cada proyecto.

## Preguntas frecuentes
${faq.map((f) => `- ${f.q} ${f.a}`).join('\n')}
`;
