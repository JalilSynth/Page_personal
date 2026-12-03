/** Catálogo de sitios de muestra (índice /samples y /es/muestras) y registro de créditos. */
export interface Sample {
  slug: string;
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
    resource: { es: 'Fraunces (400 y 600, subconjunto latino)', en: 'Fraunces (400 and 600, Latin subset)' },
    type: { es: 'Fuente tipográfica', en: 'Typeface' },
    author: 'Undercase Type (Phaedra Charles, Flavia Zimbardi)',
    license: 'SIL Open Font License 1.1',
    url: 'https://github.com/undercasetype/Fraunces',
    use: { es: 'Títulos de Tierra Alta, vía @fontsource/fraunces', en: 'Tierra Alta headings, via @fontsource/fraunces' },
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
    resource: { es: 'Íconos de marca y de WhatsApp (burbuja de chat)', en: 'Brand and WhatsApp (chat bubble) icons' },
    type: { es: 'Ícono (SVG en línea)', en: 'Icon (inline SVG)' },
    author: 'J. Muñoz Robles',
    license: 'Propios, sin restricciones (CC0)',
    url: 'https://github.com/JalilSynth/Page_personal/blob/main/src/layouts/TierraAlta.astro',
    use: { es: 'Cabecera y botón flotante de Tierra Alta; no usan el logotipo de WhatsApp', en: 'Tierra Alta header and floating button; they do not use the WhatsApp logo' },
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
