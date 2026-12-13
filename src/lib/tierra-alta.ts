/**
 * Datos de «Tierra Alta», sitio de muestra (tienda ficticia de cerámica y textiles artesanales
 * mexicanos). Todo es inventado: marca, taller, artesanos, precios y cifras. Sin DOM, sin Astro.
 */
export type Category = 'ceramica' | 'textiles' | 'cesteria';
export type Kind = 'vase' | 'bowl' | 'plate' | 'jug' | 'mug' | 'stripes' | 'diamonds' | 'shawl' | 'cushion' | 'basket' | 'tray';

export interface Product {
  slug: string;
  name: string;
  category: Category;
  technique: string;
  /** Precio de ejemplo en MXN (con IVA incluido, dato ficticio). */
  price: number;
  kind: Kind;
  tone: 1 | 2 | 3 | 4 | 5 | 6;
  artisan: string;
  size: string;
  blurb: string;
  detail: string;
  care: string;
}

export const BASE = '/es/muestras/tierra-alta';
export const WHATSAPP = '5210000000000';
export const SITE_NAME = 'Tierra Alta';

export const categories: Record<Category, string> = { ceramica: 'Cerámica', textiles: 'Textiles', cesteria: 'Cestería' };

export const products: Product[] = [
  { slug: 'jarron-ceniza', name: 'Jarrón Ceniza', category: 'ceramica', technique: 'Barro bruñido', price: 1280, kind: 'vase', tone: 1, artisan: 'Taller Los Pirules (ficticio)', size: '28 cm de alto', blurb: 'Barro bruñido a mano con bandas de engobe sobre fondo terracota.', detail: 'Levantado con la técnica de churros y pulido con piedra de río hasta lograr un brillo suave, sin esmalte. Cada pieza varía un poco en su silueta.', care: 'Limpia con un paño seco. Resiste agua para flores, pero no lo uses para hornear ni en microondas.' },
  { slug: 'cuenco-maiz', name: 'Cuenco Maíz', category: 'ceramica', technique: 'Loza vidriada', price: 420, kind: 'bowl', tone: 2, artisan: 'Doña Remedios Calvo (ficticia)', size: '14 cm de diámetro', blurb: 'Cuenco de loza con vidriado crema y borde color óxido.', detail: 'Torneado, bizcochado y vidriado sin plomo, quemado a alta temperatura. Apto para sopas, cereal y botanas.', care: 'Apto para lavavajillas y microondas. Evita cambios bruscos de temperatura.' },
  { slug: 'plato-sol-bajo', name: 'Plato Sol Bajo', category: 'ceramica', technique: 'Engobe y esgrafiado', price: 560, kind: 'plate', tone: 3, artisan: 'Taller Los Pirules (ficticio)', size: '26 cm de diámetro', blurb: 'Plato llano con círculos concéntricos rayados a mano.', detail: 'Cubierto con engobe oscuro y rayado con una púa antes de la quema, de modo que el barro claro asoma en cada línea.', care: 'Lavar a mano para conservar el contraste. Apto para alimentos.' },
  { slug: 'jarra-olivo', name: 'Jarra Olivo', category: 'ceramica', technique: 'Loza vidriada', price: 890, kind: 'jug', tone: 4, artisan: 'Doña Remedios Calvo (ficticia)', size: '1.2 litros', blurb: 'Jarra de asa ancha con vidriado verde olivo mate.', detail: 'Torneada en dos piezas y unida a mano. El vidriado verde se aplica por inmersión y se ve distinto en cada quema.', care: 'Apta para lavavajillas. No la expongas directo al fuego.' },
  { slug: 'taza-barro-par', name: 'Par de tazas Barro', category: 'ceramica', technique: 'Barro bruñido', price: 640, kind: 'mug', tone: 5, artisan: 'Taller Los Pirules (ficticio)', size: '2 piezas de 280 ml', blurb: 'Dos tazas de barro bruñido para café de olla.', detail: 'Barro rojo con interior vidriado, para que no transpire. El exterior queda bruñido y cálido al tacto.', care: 'Lavar a mano. No apta para microondas.' },
  { slug: 'mantel-surco', name: 'Mantel Surco', category: 'textiles', technique: 'Telar de pedal', price: 1850, kind: 'stripes', tone: 1, artisan: 'Cooperativa Hilos del Cerro (ficticia)', size: '150 × 220 cm', blurb: 'Mantel de algodón tejido a rayas anchas en terracota y crudo.', detail: 'Tejido en telar de pedal con algodón peinado. Las franjas se alternan a mano, así que no hay dos iguales.', care: 'Lavar en agua fría con jabón neutro. Planchar al revés mientras está húmedo.' },
  { slug: 'rebozo-alba', name: 'Rebozo Alba', category: 'textiles', technique: 'Telar de cintura', price: 2400, kind: 'shawl', tone: 6, artisan: 'Doña Eulalia Reyes (ficticia)', size: '70 × 220 cm', blurb: 'Rebozo de algodón con rapacejo anudado y trama en dos tonos.', detail: 'Tejido en telar de cintura en unas tres semanas. El rapacejo se anuda a mano y lleva figuras geométricas sencillas.', care: 'Lavar a mano en agua fría y secar a la sombra para cuidar el color.' },
  { slug: 'tapete-rombos', name: 'Tapete Rombos', category: 'textiles', technique: 'Telar de pedal', price: 3200, kind: 'diamonds', tone: 3, artisan: 'Cooperativa Hilos del Cerro (ficticia)', size: '120 × 180 cm', blurb: 'Tapete de lana con grecas de rombos en tintes naturales.', detail: 'Lana hilada y teñida con grana cochinilla, añil y nogal. Los rombos se contrastan con tonos de la misma familia.', care: 'Aspirar sin cepillo giratorio. Limpieza en seco para manchas profundas.' },
  { slug: 'funda-aurora', name: 'Funda Aurora', category: 'textiles', technique: 'Teñido natural', price: 520, kind: 'cushion', tone: 2, artisan: 'Doña Eulalia Reyes (ficticia)', size: '45 × 45 cm', blurb: 'Funda de cojín en algodón teñido con añil y cúrcuma.', detail: 'Teñida a mano en tinas pequeñas con añil y cúrcuma, con cierre de botón de madera. El tono cambia de lote en lote.', care: 'Lavar sola las primeras veces, en frío. Secar a la sombra.' },
  { slug: 'camino-trama', name: 'Camino Trama', category: 'textiles', technique: 'Telar de cintura', price: 760, kind: 'stripes', tone: 4, artisan: 'Doña Eulalia Reyes (ficticia)', size: '35 × 160 cm', blurb: 'Camino de mesa con listones verdes sobre fondo arena.', detail: 'Hecho en telar de cintura con algodón crudo y listones de color olivo. Remate con fleco corto.', care: 'Lavar a mano. Planchar a temperatura media.' },
  { slug: 'canasta-palma', name: 'Canasta Palma', category: 'cesteria', technique: 'Palma tejida', price: 680, kind: 'basket', tone: 5, artisan: 'Don Anselmo Pérez (ficticio)', size: '32 cm de alto', blurb: 'Canasta alta de palma tejida en espiral, con asas laterales.', detail: 'Palma recolectada, secada y tejida en espiral con puntada cerrada. Firme y ligera, ideal para ropa o cobijas.', care: 'Sacudir en seco. Evitar humedad prolongada.' },
  { slug: 'charola-carrizo', name: 'Charola Carrizo', category: 'cesteria', technique: 'Carrizo tejido', price: 450, kind: 'tray', tone: 6, artisan: 'Don Anselmo Pérez (ficticio)', size: '38 cm de diámetro', blurb: 'Charola redonda de carrizo con orilla reforzada.', detail: 'Carrizo partido y tejido en trama cruzada. Sirve para pan, fruta o como base de plantas.', care: 'Limpiar con paño ligeramente húmedo y secar de inmediato.' },
];

export const techniques = [...new Set(products.map((p) => p.technique))].sort((a, b) => a.localeCompare(b, 'es'));

export type PriceBand = 'all' | 'lt500' | '500-1000' | 'gt1000';
export const priceBands: [PriceBand, string][] = [
  ['all', 'Todos los precios'],
  ['lt500', 'Hasta $500 MXN'],
  ['500-1000', '$500 MXN a $1,000 MXN'],
  ['gt1000', 'Más de $1,000 MXN'],
];

export function inBand(price: number, band: PriceBand): boolean {
  if (band === 'lt500') return price <= 500;
  if (band === '500-1000') return price > 500 && price <= 1000;
  if (band === 'gt1000') return price > 1000;
  return true;
}

export const mxn = (n: number) => `$${n.toLocaleString('es-MX')} MXN`;
export const productUrl = (slug: string) => `${BASE}/producto/${slug}`;
/** Foto de catálogo: render de Blender del modelo 3D de la pieza (tools/blender/tierra-alta-fotos.mjs). */
export const PHOTOS = '/samples/tierra-alta/v1/';
export const photoUrl = (slug: string, size: 400 | 800 = 400, ext: 'webp' | 'avif' = 'webp') => `${PHOTOS}${slug}-${size}.${ext}`;
export const imgUrl = (slug: string) => photoUrl(slug, 400);
export const FREE_SHIPPING = 1500;
export const SHIPPING_FEE = 150;

export const faq: { q: string; a: string }[] = [
  { q: '¿Tierra Alta es una tienda real?', a: 'No. Es un sitio de muestra hecho por J. Muñoz Robles para enseñar cómo se vería una tienda en línea de artesanías. La marca, los artesanos, los precios y los testimonios son ficticios y no se vende nada.' },
  { q: '¿Cuánto tarda un pedido en llegar?', a: 'En esta tienda de ejemplo, los pedidos salen en 2 a 4 días hábiles y llegan en 3 a 7 días hábiles según la zona. Las piezas hechas bajo pedido tardan hasta 3 semanas.' },
  { q: '¿Cuánto cuesta el envío?', a: 'Ejemplo: $150 MXN a todo México, y gratis en compras de $1,500 MXN o más.' },
  { q: '¿Cómo llegan las piezas de cerámica?', a: 'Cada pieza va envuelta en papel kraft y fibra de coco, dentro de una caja doble. Si llega dañada, se repone sin costo avisando en las primeras 48 horas.' },
  { q: '¿Por qué dos piezas del mismo modelo se ven distintas?', a: 'Porque están hechas a mano. El color del vidriado, la silueta y el tejido varían un poco; eso es parte del oficio y no se considera defecto.' },
  { q: '¿Puedo pedir mayoreo o regalos corporativos?', a: 'Ejemplo: sí, desde 12 piezas con descuento y empaque personalizado. Escribe por WhatsApp con tu lista y fecha.' },
  { q: '¿Cómo cuido mis piezas?', a: 'Cada ficha de producto trae sus cuidados. En general, lava la cerámica sin cambios bruscos de temperatura y los textiles en agua fría, secados a la sombra.' },
];

export const testimonials = [
  { who: 'Mariana (nombre ficticio)', text: 'El mantel llegó perfecto y el color es igual al de la foto. Lo uso todos los domingos.' },
  { who: 'Rodrigo (nombre ficticio)', text: 'Pedí cuatro cuencos y vinieron envueltos con muchísimo cuidado.' },
  { who: 'Itzel (nombre ficticio)', text: 'Me respondieron por WhatsApp en minutos y me ayudaron a elegir un regalo.' },
];

export const stats = [
  { n: '38', l: 'artesanos (cifra de ejemplo)' },
  { n: '4', l: 'estados de origen (cifra de ejemplo)' },
  { n: '12', l: 'piezas en el catálogo de muestra' },
];

export const orgJsonLd = (site: string) => ({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${site}${BASE}#org`,
      name: SITE_NAME,
      url: `${site}${BASE}`,
      description: 'Tienda ficticia de cerámica y textiles artesanales mexicanos. Sitio de muestra: no vende productos reales.',
      telephone: `+${WHATSAPP}`,
      areaServed: 'MX',
      slogan: 'Hecho a mano, con calma.',
    },
    { '@type': 'WebSite', '@id': `${site}${BASE}#web`, url: `${site}${BASE}`, name: SITE_NAME, inLanguage: 'es-MX', publisher: { '@id': `${site}${BASE}#org` } },
  ],
});

export const faqJsonLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
});

export const productJsonLd = (p: Product, site: string) => ({
  '@context': 'https://schema.org',
  '@type': 'Product',
  name: p.name,
  description: `${p.blurb} ${p.detail}`,
  image: `${site}${photoUrl(p.slug, 800)}`,
  sku: p.slug,
  category: categories[p.category],
  material: p.technique,
  brand: { '@type': 'Brand', name: SITE_NAME },
  url: `${site}${productUrl(p.slug)}`,
  offers: {
    '@type': 'Offer',
    url: `${site}${productUrl(p.slug)}`,
    price: String(p.price),
    priceCurrency: 'MXN',
    availability: 'https://schema.org/InStock',
    itemCondition: 'https://schema.org/NewCondition',
    seller: { '@id': `${site}${BASE}#org` },
  },
});

export const llmsTxt = (site: string) => `# ${SITE_NAME}
> EJEMPLO: sitio de muestra de J. Muñoz Robles. ${SITE_NAME} es una tienda ficticia de cerámica y textiles artesanales mexicanos. No existe ni vende nada; sirve para enseñar qué contiene un llms.txt.

## Qué es
- Catálogo de 12 piezas de ejemplo en tres categorías: cerámica, textiles y cestería.
- Precios en pesos mexicanos (MXN), con IVA incluido. Todos son datos de ejemplo.
- Envíos de ejemplo a todo México: $${SHIPPING_FEE} MXN, gratis desde $${FREE_SHIPPING} MXN.

## Páginas
- [Inicio y catálogo](${site}${BASE}): categorías, filtros, envíos y preguntas frecuentes.
${products.map((p) => `- [${p.name}](${site}${productUrl(p.slug)}): ${p.blurb} ${mxn(p.price)} (ejemplo).`).join('\n')}

## Datos estructurados
- Organization, WebSite y FAQPage en el inicio; Product y Offer en cada ficha (JSON-LD, schema.org).

## Preguntas frecuentes
${faq.map((f) => `- ${f.q} ${f.a}`).join('\n')}
`;
