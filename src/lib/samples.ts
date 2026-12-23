/** Catálogo de sitios de muestra (índice /samples y /es/muestras) y registro de créditos. */
import type { Lang } from '../i18n/ui';
import { isExtra, locales } from '../i18n/bundle';

export type SampleSlug = 'tierra-alta' | 'clinica-alba' | 'grupo-basalto' | 'rivera-ochoa' | 'academia-polar' | 'cafecito-riquito' | 'ultraviola' | 'umbral-nori';

export interface Sample {
  slug: SampleSlug;
  name: string;
  /** Capturas: archivo en src/assets/samples/<slug>.png (generado con scripts/capture-samples.mjs). */
  sector: { es: string; en: string };
  blurb: { es: string; en: string };
  /** Ruta de la demo (solo en español). */
  url: string;
  tags: { es: string[]; en: string[] };
}

export const samples: Sample[] = [
  {
    slug: 'tierra-alta',
    name: 'Tierra Alta',
    sector: { es: 'Tienda en línea · artesanías', en: 'Online store · handmade goods' },
    blurb: {
      es: 'Cerámica y textiles artesanales: catálogo con filtros, ficha de producto, carrito simulado, envíos y FAQ.',
      en: 'Handmade ceramics and textiles: filterable catalog, product pages, simulated cart, shipping info and FAQ.',
    },
    url: '/es/muestras/tierra-alta',
    tags: { es: ['Catálogo', 'Carrito de prueba', 'schema.org', 'llms.txt'], en: ['Catalog', 'Test cart', 'schema.org', 'llms.txt'] },
  },
  {
    slug: 'clinica-alba',
    name: 'Clínica Alba',
    sector: { es: 'Clínica · medicina general y especialidades', en: 'Clinic · general medicine and specialties' },
    blurb: {
      es: 'Clínica ficticia: especialidades, médicos de ejemplo, agenda de citas simulada, aviso de privacidad y preguntas frecuentes.',
      en: 'Fictional clinic: specialties, example doctors, simulated appointment booking, privacy notice and FAQ.',
    },
    url: '/es/muestras/clinica-alba',
    tags: { es: ['Agenda simulada', 'Aviso de privacidad', 'schema.org', 'llms.txt'], en: ['Simulated booking', 'Privacy notice', 'schema.org', 'llms.txt'] },
  },
  {
    slug: 'grupo-basalto',
    name: 'Grupo Basalto',
    sector: { es: 'Constructora y desarrolladora', en: 'Construction and development' },
    blurb: {
      es: 'Constructora ficticia: portafolio de proyectos con filtros, fichas de obra, proceso, cotización simulada y preguntas frecuentes.',
      en: 'Fictional construction company: filterable project portfolio, project pages, process, simulated quote and FAQ.',
    },
    url: '/es/muestras/grupo-basalto',
    tags: { es: ['Portafolio con filtros', 'Cotización simulada', 'schema.org', 'llms.txt'], en: ['Filterable portfolio', 'Simulated quote', 'schema.org', 'llms.txt'] },
  },
  {
    slug: 'rivera-ochoa',
    name: 'Rivera & Ochoa',
    sector: { es: 'Despacho contable y legal', en: 'Accounting and law firm' },
    blurb: {
      es: 'Despacho ficticio para PyMEs: áreas de práctica, equipo de ejemplo, calculadora ilustrativa, blog, agenda simulada y preguntas frecuentes.',
      en: 'Fictional firm for small businesses: practice areas, example team, illustrative calculator, blog, simulated booking and FAQ.',
    },
    url: '/es/muestras/rivera-ochoa',
    tags: { es: ['Calculadora', 'Blog', 'Agenda simulada', 'schema.org', 'llms.txt'], en: ['Calculator', 'Blog', 'Simulated booking', 'schema.org', 'llms.txt'] },
  },
  {
    slug: 'academia-polar',
    name: 'Academia Polar',
    sector: { es: 'Academia de cursos y regularización', en: 'Tutoring and course academy' },
    blurb: {
      es: 'Academia ficticia: cursos por nivel y materia con filtro, inscripción simulada, calendario de grupos y preguntas frecuentes para padres.',
      en: 'Fictional academy: courses by level and subject with filter, simulated enrollment, class calendar and FAQ for parents.',
    },
    url: '/es/muestras/academia-polar',
    tags: { es: ['Filtro de cursos', 'Inscripción simulada', 'Calendario', 'schema.org', 'llms.txt'], en: ['Course filter', 'Simulated enrollment', 'Calendar', 'schema.org', 'llms.txt'] },
  },
  {
    slug: 'cafecito-riquito',
    name: 'Un cafecito riquito riquito',
    sector: { es: 'Cafetería de especialidad', en: 'Specialty coffee shop' },
    blurb: {
      es: 'Cafetería ficticia: menú con filtro por categoría, precios de ejemplo, pedido para recoger simulado, horario y preguntas frecuentes.',
      en: 'Fictional coffee shop: menu with category filter, example prices, simulated pickup order, opening hours and FAQ.',
    },
    url: '/es/muestras/cafecito-riquito',
    tags: { es: ['Menú con filtro', 'Pedido para recoger simulado', 'schema.org', 'llms.txt'], en: ['Filterable menu', 'Simulated pickup order', 'schema.org', 'llms.txt'] },
  },
  {
    slug: 'ultraviola',
    name: 'Ultraviola',
    sector: { es: 'Producto · audífonos (motion site)', en: 'Product · headphones (motion site)' },
    blurb: {
      es: 'Audífonos ficticios: recorrido 3D por capítulos al hacer scroll, puntos anclados al modelo, luces RGB en shader y respaldo fijo.',
      en: 'Fictional headphones: scroll-driven 3D tour in chapters, model-anchored callouts, RGB lights in a shader and a static fallback.',
    },
    url: '/es/muestras/ultraviola',
    tags: { es: ['3D con scroll', 'three.js', 'Blender', 'Respaldo sin 3D'], en: ['Scroll 3D', 'three.js', 'Blender', 'No-3D fallback'] },
  },
  {
    slug: 'umbral-nori',
    name: 'Umbral Nori',
    sector: { es: 'Restaurante · sushi de autor (motion site)', en: 'Restaurant · signature sushi (motion site)' },
    blurb: {
      es: 'Sushi ficticio: carta giratoria con pestañas y filtro, vista explosionada de cada platillo por capas, precios en MXN y alérgenos.',
      en: 'Fictional sushi bar: rotating menu with tabs and filter, layer-by-layer exploded view of each dish, MXN prices and allergens.',
    },
    url: '/es/muestras/umbral-nori',
    tags: { es: ['Carrusel 3D en CSS', 'Vista explosionada', 'Alérgenos', 'schema.org'], en: ['CSS 3D carousel', 'Exploded view', 'Allergens', 'schema.org'] },
  },
];

export interface Credit {
  resource: { es: string; en: string };
  type: { es: string; en: string };
  author: string;
  license: string;
  url: string;
  use: { es: string; en: string };
}

export const credits: Credit[] = [
  {
    resource: { es: 'Barlow Condensed (600, subconjunto latino)', en: 'Barlow Condensed (600, Latin subset)' },
    type: { es: 'Fuente tipográfica', en: 'Typeface' },
    author: 'Jeremy Tribby',
    license: 'SIL Open Font License 1.1',
    url: 'https://github.com/jpt/barlow',
    use: { es: 'Títulos de Ultraviola, vía @fontsource/barlow-condensed', en: 'Ultraviola headings, via @fontsource/barlow-condensed' },
  },
  {
    resource: { es: 'Lexend (400, subconjunto latino)', en: 'Lexend (400, Latin subset)' },
    type: { es: 'Fuente tipográfica', en: 'Typeface' },
    author: 'Bonnie Shaver-Troup, Thomas Jockin y colaboradores',
    license: 'SIL Open Font License 1.1',
    url: 'https://github.com/googlefonts/lexend',
    use: { es: 'Texto de Ultraviola, vía @fontsource/lexend', en: 'Ultraviola body text, via @fontsource/lexend' },
  },
  {
    resource: { es: 'Modelo 3D (Blender por código) y renders de Ultraviola', en: 'Ultraviola 3D model (scripted Blender) and renders' },
    type: { es: 'Modelo 3D e imágenes (Blender, por código)', en: '3D model and images (Blender, procedural)' },
    author: 'J. Muñoz Robles (generados por código)',
    license: 'Propios, sin restricciones (CC0)',
    url: 'https://www.blender.org/',
    use: { es: 'Escena 3D, póster e imágenes fijas de Ultraviola', en: 'Ultraviola 3D scene, poster and still images' },
  },
  {
    resource: { es: 'Fotos de los 13 platillos de Umbral Nori (completas y por capa)', en: 'Photos of the 13 Umbral Nori dishes (whole and per layer)' },
    type: { es: 'Imagen generada con IA (Nano Banana en Higgsfield), recortada y alineada por código', en: 'AI-generated image (Nano Banana on Higgsfield), cut out and aligned by script' },
    author: 'J. Muñoz Robles (generadas con IA)',
    license: 'Propias, sin restricciones (CC0)',
    url: 'https://github.com/JalilSynth/Page_personal/blob/main/scripts/umbral-nori-align.py',
    use: { es: 'Carta, vista explosionada y portada de Umbral Nori', en: 'Umbral Nori menu, exploded view and hero' },
  },
  {
    resource: { es: 'Logo de Umbral Nori', en: 'Umbral Nori logo' },
    type: { es: 'Ilustración (SVG)', en: 'Illustration (SVG)' },
    author: 'J. Muñoz Robles (hecho por código)',
    license: 'Propio, sin restricciones (CC0)',
    url: 'https://github.com/JalilSynth/Page_personal/blob/main/src/lib/umbral-nori-art.ts',
    use: { es: 'Encabezado de Umbral Nori', en: 'Umbral Nori header' },
  },
  {
    resource: { es: 'Young Serif (400, subconjunto latino)', en: 'Young Serif (400, Latin subset)' },
    type: { es: 'Fuente tipográfica', en: 'Typeface' },
    author: 'Bastien Sozeau',
    license: 'SIL Open Font License 1.1',
    url: 'https://github.com/noirblancrouge/YoungSerif',
    use: { es: 'Títulos de Tierra Alta, vía @fontsource/young-serif', en: 'Tierra Alta headings, via @fontsource/young-serif' },
  },
  {
    resource: { es: 'DM Sans (400 y 600, subconjunto latino)', en: 'DM Sans (400 and 600, Latin subset)' },
    type: { es: 'Fuente tipográfica', en: 'Typeface' },
    author: 'Colophon Foundry (Jonny Pinhorn) para Google Fonts',
    license: 'SIL Open Font License 1.1',
    url: 'https://github.com/googlefonts/dm-fonts',
    use: { es: 'Texto de Tierra Alta, vía @fontsource/dm-sans', en: 'Tierra Alta body text, via @fontsource/dm-sans' },
  },
  {
    resource: { es: 'Saira y Saira Condensed', en: 'Saira and Saira Condensed' },
    type: { es: 'Fuente tipográfica', en: 'Typeface' },
    author: 'Omnibus-Type',
    license: 'SIL Open Font License 1.1',
    url: 'https://github.com/Omnibus-Type/Saira',
    use: { es: 'Sitio principal y esta sección, vía @fontsource/saira', en: 'Main site and this section, via @fontsource/saira' },
  },
  {
    resource: { es: 'Ilustraciones de producto y de portada de Tierra Alta (12 piezas y 1 escena)', en: 'Tierra Alta product and hero illustrations (12 pieces and 1 scene)' },
    type: { es: 'Ilustración (SVG)', en: 'Illustration (SVG)' },
    author: 'J. Muñoz Robles (generadas por código)',
    license: 'Propias, sin restricciones (CC0)',
    url: 'https://github.com/JalilSynth/Page_personal/blob/main/src/lib/tierra-alta-art.ts',
    use: { es: 'Catálogo, fichas y portada de Tierra Alta', en: 'Tierra Alta catalog, product pages and hero' },
  },
  {
    resource: { es: 'Nunito (400, 600 y 800, subconjunto latino)', en: 'Nunito (400, 600 and 800, Latin subset)' },
    type: { es: 'Fuente tipográfica', en: 'Typeface' },
    author: 'Vernon Adams, Jacques Le Bailly, Manvel Shmavonyan y Alexei Vanyashin',
    license: 'SIL Open Font License 1.1',
    url: 'https://github.com/googlefonts/nunito',
    use: { es: 'Texto y títulos de Clínica Alba, vía @fontsource/nunito', en: 'Clínica Alba text and headings, via @fontsource/nunito' },
  },
  {
    resource: { es: 'Ilustraciones de Clínica Alba (fachada y 6 íconos de especialidad)', en: 'Clínica Alba illustrations (facade and 6 specialty icons)' },
    type: { es: 'Ilustración (SVG)', en: 'Illustration (SVG)' },
    author: 'J. Muñoz Robles (generadas por código)',
    license: 'Propias, sin restricciones (CC0)',
    url: 'https://github.com/JalilSynth/Page_personal/blob/main/src/lib/clinica-alba-art.ts',
    use: { es: 'Portada y especialidades de Clínica Alba', en: 'Clínica Alba hero and specialties' },
  },
  {
    resource: { es: 'Retratos de los 7 médicos de Clínica Alba', en: 'Portraits of the 7 Clínica Alba doctors' },
    type: { es: 'Imagen generada con IA (Nano Banana Pro en Higgsfield); personas ficticias', en: 'AI-generated image (Nano Banana Pro on Higgsfield); fictional people' },
    author: 'J. Muñoz Robles (generadas con IA)',
    license: 'Propias, sin restricciones (CC0)',
    url: 'https://higgsfield.ai/',
    use: { es: 'Médicos de Clínica Alba; no son fotos de personas reales', en: 'Clínica Alba doctors; not photos of real people' },
  },
  {
    resource: { es: 'Barlow Condensed (700 y 800) y Barlow (400 y 600), subconjunto latino', en: 'Barlow Condensed (700 and 800) and Barlow (400 and 600), Latin subset' },
    type: { es: 'Fuente tipográfica', en: 'Typeface' },
    author: 'The Barlow Project Authors (Jeremy Tribby)',
    license: 'SIL Open Font License 1.1',
    url: 'https://github.com/jpt/barlow',
    use: { es: 'Títulos y texto de Grupo Basalto, vía @fontsource/barlow-condensed y @fontsource/barlow', en: 'Grupo Basalto headings and text, via @fontsource/barlow-condensed and @fontsource/barlow' },
  },
  {
    resource: { es: 'Dibujos de Grupo Basalto (portada y 10 alzados de proyecto)', en: 'Grupo Basalto drawings (hero and 10 project elevations)' },
    type: { es: 'Ilustración (SVG)', en: 'Illustration (SVG)' },
    author: 'J. Muñoz Robles (generadas por código)',
    license: 'Propias, sin restricciones (CC0)',
    url: 'https://github.com/JalilSynth/Page_personal/blob/main/src/lib/grupo-basalto-art.ts',
    use: { es: 'Portada y proyectos de Grupo Basalto; no son fotos de obras reales', en: 'Grupo Basalto hero and projects; they are not photos of real buildings' },
  },
  {
    resource: { es: 'Libre Caslon Text (400, 400 cursiva y 700), subconjunto latino', en: 'Libre Caslon Text (400, 400 italic and 700), Latin subset' },
    type: { es: 'Fuente tipográfica', en: 'Typeface' },
    author: 'Impallari Type (Pablo Impallari, Rodrigo Fuenzalida)',
    license: 'SIL Open Font License 1.1',
    url: 'https://github.com/impallari/Libre-Caslon-Text',
    use: { es: 'Títulos de Rivera & Ochoa, vía @fontsource/libre-caslon-text', en: 'Rivera & Ochoa headings, via @fontsource/libre-caslon-text' },
  },
  {
    resource: { es: 'Source Sans 3 (400 y 600), subconjunto latino', en: 'Source Sans 3 (400 and 600), Latin subset' },
    type: { es: 'Fuente tipográfica', en: 'Typeface' },
    author: 'Paul D. Hunt para Adobe',
    license: 'SIL Open Font License 1.1',
    url: 'https://github.com/adobe-fonts/source-sans',
    use: { es: 'Texto de Rivera & Ochoa, vía @fontsource/source-sans-3', en: 'Rivera & Ochoa body text, via @fontsource/source-sans-3' },
  },
  {
    resource: { es: 'Ilustraciones de Rivera & Ochoa (portada, marca, 6 íconos de área y 4 monogramas)', en: 'Rivera & Ochoa illustrations (hero, brand mark, 6 area icons and 4 monograms)' },
    type: { es: 'Ilustración (SVG)', en: 'Illustration (SVG)' },
    author: 'J. Muñoz Robles (generadas por código)',
    license: 'Propias, sin restricciones (CC0)',
    url: 'https://github.com/JalilSynth/Page_personal/blob/main/src/lib/rivera-ochoa-art.ts',
    use: { es: 'Portada, áreas y equipo de Rivera & Ochoa; los monogramas no son fotos de personas', en: 'Rivera & Ochoa hero, areas and team; monograms are not photos of people' },
  },
  {
    resource: { es: 'Fredoka (500 y 700), subconjunto latino', en: 'Fredoka (500 and 700), Latin subset' },
    type: { es: 'Fuente tipográfica', en: 'Typeface' },
    author: 'Milena Brandão, Hafontia (Google Fonts)',
    license: 'SIL Open Font License 1.1',
    url: 'https://github.com/hafontia-zz/Fredoka',
    use: { es: 'Títulos de Academia Polar, vía @fontsource/fredoka', en: 'Academia Polar headings, via @fontsource/fredoka' },
  },
  {
    resource: { es: 'Lexend (400 y 600), subconjunto latino', en: 'Lexend (400 and 600), Latin subset' },
    type: { es: 'Fuente tipográfica', en: 'Typeface' },
    author: 'Bonnie Shaver-Troup, Thomas Jockin y Santiago Orozco (Lexend Project)',
    license: 'SIL Open Font License 1.1',
    url: 'https://github.com/googlefonts/lexend',
    use: { es: 'Texto de Academia Polar, vía @fontsource/lexend', en: 'Academia Polar body text, via @fontsource/lexend' },
  },
  {
    resource: { es: 'Ilustraciones de Academia Polar (portada con osito, marca y 5 íconos de materia)', en: 'Academia Polar illustrations (bear hero, brand mark and 5 subject icons)' },
    type: { es: 'Ilustración (SVG)', en: 'Illustration (SVG)' },
    author: 'J. Muñoz Robles (generadas por código)',
    license: 'Propias, sin restricciones (CC0)',
    url: 'https://github.com/JalilSynth/Page_personal/blob/main/src/lib/academia-polar-art.ts',
    use: { es: 'Portada y cursos de Academia Polar', en: 'Academia Polar hero and courses' },
  },
  {
    resource: { es: 'Retratos de los 4 profesores de Academia Polar', en: 'Portraits of the 4 Academia Polar teachers' },
    type: { es: 'Imagen generada con IA (Nano Banana Pro en Higgsfield); personas ficticias', en: 'AI-generated image (Nano Banana Pro on Higgsfield); fictional people' },
    author: 'J. Muñoz Robles (generadas con IA)',
    license: 'Propias, sin restricciones (CC0)',
    url: 'https://higgsfield.ai/',
    use: { es: 'Profesores de Academia Polar; no son fotos de personas reales', en: 'Academia Polar teachers; not photos of real people' },
  },
  {
    resource: { es: 'Schibsted Grotesk (400, 600 y 800), subconjunto latino', en: 'Schibsted Grotesk (400, 600 and 800), Latin subset' },
    type: { es: 'Fuente tipográfica', en: 'Typeface' },
    author: 'The Schibsted Grotesk Project Authors',
    license: 'SIL Open Font License 1.1',
    url: 'https://github.com/schibsted/schibsted-grotesk',
    use: { es: 'Laboratorio de pronóstico, vía @fontsource/schibsted-grotesk', en: 'Forecast lab, via @fontsource/schibsted-grotesk' },
  },
  {
    resource: { es: 'Bricolage Grotesque (400, 600 y 800), subconjunto latino', en: 'Bricolage Grotesque (400, 600 and 800), Latin subset' },
    type: { es: 'Fuente tipográfica', en: 'Typeface' },
    author: 'The Bricolage Grotesque Project Authors',
    license: 'SIL Open Font License 1.1',
    url: 'https://github.com/ateliertriay/bricolage',
    use: { es: 'Panel de Casa Pomelo, vía @fontsource/bricolage-grotesque', en: 'Casa Pomelo panel, via @fontsource/bricolage-grotesque' },
  },
  {
    resource: { es: 'Gloock (400), subconjunto latino', en: 'Gloock (400), Latin subset' },
    type: { es: 'Fuente tipográfica', en: 'Typeface' },
    author: 'The Gloock Project Authors',
    license: 'SIL Open Font License 1.1',
    url: 'https://github.com/duartp/gloock',
    use: { es: 'Títulos de Un cafecito riquito riquito, vía @fontsource/gloock', en: 'Un cafecito riquito riquito headings, via @fontsource/gloock' },
  },
  {
    resource: { es: 'Karla (400 y 700), subconjunto latino', en: 'Karla (400 and 700), Latin subset' },
    type: { es: 'Fuente tipográfica', en: 'Typeface' },
    author: 'Jonathan Pinhorn (Karla Project Authors)',
    license: 'SIL Open Font License 1.1',
    url: 'https://github.com/googlefonts/karla',
    use: { es: 'Texto de Un cafecito riquito riquito, vía @fontsource/karla', en: 'Un cafecito riquito riquito body text, via @fontsource/karla' },
  },
  {
    resource: { es: 'Ilustraciones de Un cafecito riquito riquito (portada con taza, marca y 4 íconos de categoría)', en: 'Un cafecito riquito riquito illustrations (cup hero, brand mark and 4 category icons)' },
    type: { es: 'Ilustración (SVG)', en: 'Illustration (SVG)' },
    author: 'J. Muñoz Robles (generadas por código)',
    license: 'Propias, sin restricciones (CC0)',
    url: 'https://github.com/JalilSynth/Page_personal/blob/main/src/lib/cafecito-riquito-art.ts',
    use: { es: 'Portada, menú y marca de Un cafecito riquito riquito; no son fotos de productos reales', en: 'Un cafecito riquito riquito hero, menu and brand; they are not photos of real products' },
  },
  {
    resource: { es: 'Íconos de marca y de WhatsApp (burbuja de chat)', en: 'Brand and WhatsApp (chat bubble) icons' },
    type: { es: 'Ícono (SVG en línea)', en: 'Icon (inline SVG)' },
    author: 'J. Muñoz Robles',
    license: 'Propios, sin restricciones (CC0)',
    url: 'https://github.com/JalilSynth/Page_personal/blob/main/src/layouts/TierraAlta.astro',
    use: { es: 'Cabecera y botón flotante de Tierra Alta, Clínica Alba, Grupo Basalto, Rivera & Ochoa, Academia Polar y Un cafecito riquito riquito; no usan el logotipo de WhatsApp', en: 'Tierra Alta, Clínica Alba, Grupo Basalto, Rivera & Ochoa, Academia Polar and Un cafecito riquito riquito header and floating button; they do not use the WhatsApp logo' },
  },
  {
    resource: { es: 'Capturas de las tarjetas de este índice', en: 'Card screenshots on this index' },
    type: { es: 'Captura de pantalla', en: 'Screenshot' },
    author: 'J. Muñoz Robles (de las propias demos)',
    license: 'Propias, sin restricciones (CC0)',
    url: 'https://github.com/JalilSynth/Page_personal/blob/main/scripts/capture-samples.mjs',
    use: { es: 'Tarjetas de /es/muestras y /samples', en: 'Cards on /es/muestras and /samples' },
  },
  {
    resource: { es: 'Fotografías', en: 'Photographs' },
    type: { es: 'Foto', en: 'Photo' },
    author: '—',
    license: '—',
    url: '',
    use: { es: 'Ninguna: no se usan fotos de terceros', en: 'None: no third-party photos are used' },
  },
];

/** Textos de la ficha del índice en el idioma pedido (pt/fr/de vienen de src/i18n/locales). */
export function sampleText(s: Sample, lang: Lang): { sector: string; blurb: string; tags: readonly string[] } {
  if (isExtra(lang)) return locales[lang].samples[s.slug];
  return { sector: s.sector[lang], blurb: s.blurb[lang], tags: s.tags[lang] };
}
