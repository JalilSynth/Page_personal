/**
 * Datos de «Un cafecito riquito riquito», sitio de muestra (cafetería de especialidad ficticia). Todo es inventado:
 * marca, productos, precios, testimonios, teléfono, dirección y horarios. No se afirma nada de salud ni de alérgenos.
 * Sin DOM ni Astro.
 */
import { mxn } from './cafecito-riquito-logic';
export { mxn };

export const BASE = '/es/muestras/cafecito-riquito';
export const SITE_NAME = 'Un cafecito riquito riquito';
/** Número de ejemplo (no atiende nadie). */
export const WHATSAPP = '5210000000000';
export const PHONE_TEXT = '00 0000 0000';
export const ADDRESS = { street: 'Calle Ejemplo 123, Col. Centro', city: 'Ciudad Ficticia', zip: '00000' };
export const HOURS = [
  { days: 'Lunes a viernes', text: '7:00 a 20:00 h', dow: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '07:00', closes: '20:00' },
  { days: 'Sábado', text: '8:00 a 21:00 h', dow: ['Saturday'], opens: '08:00', closes: '21:00' },
  { days: 'Domingo', text: '8:00 a 15:00 h', dow: ['Sunday'], opens: '08:00', closes: '15:00' },
];

export type Cat = 'cafe' | 'metodos' | 'sin-cafe' | 'panaderia';
export const cats: { key: Cat; name: string; hint: string }[] = [
  { key: 'cafe', name: 'Café', hint: 'Espresso y bebidas con leche' },
  { key: 'metodos', name: 'Métodos', hint: 'Filtrados, prensa y frío' },
  { key: 'sin-cafe', name: 'Sin café', hint: 'Chocolate, té y más' },
  { key: 'panaderia', name: 'Panadería y postres', hint: 'Horneado del día' },
];
export const catName = (k: Cat) => cats.find((c) => c.key === k)!.name;

export interface Item { id: string; name: string; cat: Cat; price: number; text: string }
/** Precios de EJEMPLO. */
export const items: Item[] = [
  { id: 'espresso', name: 'Espresso', cat: 'cafe', price: 38, text: 'Corto, denso y con crema. El punto de partida.' },
  { id: 'americano', name: 'Americano', cat: 'cafe', price: 42, text: 'Espresso alargado con agua caliente, suave y limpio.' },
  { id: 'cortado', name: 'Cortado', cat: 'cafe', price: 48, text: 'Espresso con un poco de leche para redondear la acidez.' },
  { id: 'capuchino', name: 'Capuchino', cat: 'cafe', price: 58, text: 'Espresso, leche vaporizada y una capa de espuma cremosa.' },
  { id: 'latte-vainilla', name: 'Latte de vainilla', cat: 'cafe', price: 62, text: 'Leche cremosa, espresso y vainilla con poca azúcar.' },
  { id: 'moka', name: 'Moka de la casa', cat: 'cafe', price: 68, text: 'Espresso con chocolate oscuro y leche. La favorita de ejemplo.' },
  { id: 'cafe-olla', name: 'Café de olla', cat: 'cafe', price: 45, text: 'Canela y piloncillo, en taza de barro.' },
  { id: 'v60', name: 'Filtrado V60', cat: 'metodos', price: 75, text: 'Taza limpia y aromática, preparada a mano con café de temporada.' },
  { id: 'chemex', name: 'Chemex para dos', cat: 'metodos', price: 120, text: 'Para compartir: dulce, ligero y de mucho aroma.' },
  { id: 'prensa', name: 'Prensa francesa', cat: 'metodos', price: 70, text: 'Cuerpo completo y textura redonda, sin filtro de papel.' },
  { id: 'aeropress', name: 'Aeropress', cat: 'metodos', price: 72, text: 'Intensa y brillante, en pocos minutos.' },
  { id: 'cold-brew', name: 'Cold brew', cat: 'metodos', price: 65, text: 'Infusionado en frío por muchas horas, servido con hielo.' },
  { id: 'chocolate', name: 'Chocolate caliente', cat: 'sin-cafe', price: 60, text: 'Cacao espeso con un toque de canela. Sin café.' },
  { id: 'chai', name: 'Chai especiado', cat: 'sin-cafe', price: 58, text: 'Té negro con canela, cardamomo y leche espumada.' },
  { id: 'te-hierbas', name: 'Té de hierbas', cat: 'sin-cafe', price: 40, text: 'Manzanilla, menta y hierbabuena en tetera individual.' },
  { id: 'limonada', name: 'Limonada de jengibre', cat: 'sin-cafe', price: 48, text: 'Limón, jengibre y hielo. Fresca y poco dulce.' },
  { id: 'matcha', name: 'Matcha latte', cat: 'sin-cafe', price: 68, text: 'Té verde en polvo batido con leche, frío o caliente.' },
  { id: 'concha', name: 'Concha de vainilla', cat: 'panaderia', price: 30, text: 'Pan dulce suave con cubierta crujiente, horneado temprano.' },
  { id: 'croissant', name: 'Croissant de mantequilla', cat: 'panaderia', price: 45, text: 'Hojaldrado y dorado, mejor si lo comes tibio.' },
  { id: 'pan-elote', name: 'Pan de elote', cat: 'panaderia', price: 42, text: 'Húmedo y dulce, con granos de elote tierno.' },
  { id: 'rol-canela', name: 'Rol de canela', cat: 'panaderia', price: 52, text: 'Espiral esponjosa con glaseado de queso crema.' },
  { id: 'brownie', name: 'Brownie de cacao', cat: 'panaderia', price: 55, text: 'Denso, de chocolate oscuro y con borde crujiente.' },
  { id: 'pay-limon', name: 'Pay de limón', cat: 'panaderia', price: 62, text: 'Base de galleta, crema de limón y merengue ligero.' },
];
export const itemById = (id: string) => items.find((i) => i.id === id);
export const prices: Record<string, number> = Object.fromEntries(items.map((i) => [i.id, i.price]));
export const featured = ['moka', 'v60', 'concha', 'chai'].map((id) => itemById(id)!);
export const priceRange = () => `${mxn(Math.min(...items.map((i) => i.price)))} a ${mxn(Math.max(...items.map((i) => i.price)))}`;

export const testimonials = [
  { text: 'Pedí desde el celular y cuando llegué ya estaba listo. El café de olla sabe a casa.', who: 'Cliente de ejemplo' },
  { text: 'El V60 del sábado es mi plan favorito, y el pan de elote nunca falla.', who: 'Cliente de ejemplo' },
  { text: 'Hay lugar para trabajar un rato y nadie te apura. Y el chai está muy bueno.', who: 'Cliente de ejemplo' },
];

export const faq = [
  { q: '¿Esta cafetería existe de verdad?', a: 'No. Es un sitio de muestra hecho por J. Muñoz Robles para enseñar cómo se vería el sitio de una cafetería de especialidad. La marca, los productos, los precios, los testimonios, el teléfono, la dirección y los horarios son ficticios.' },
  { q: '¿Cómo funciona el pedido para recoger?', a: 'Eliges tus productos, la hora de recogida y escribes un nombre. En esta demostración es una simulación: no se envía nada, no se guarda nada, no se cobra y nadie prepara el pedido.' },
  { q: '¿Se puede pagar en línea?', a: 'En este sitio de muestra no. En una cafetería real se pagaría al recoger o con un enlace de pago, según lo que convenga al negocio.' },
  { q: '¿Cuánto cuestan las bebidas?', a: `Ejemplo: de ${mxn(Math.min(...items.map((i) => i.price)))} a ${mxn(Math.max(...items.map((i) => i.price)))}. Son precios inventados y no constituyen una oferta.` },
  { q: '¿Tienen opciones sin café?', a: 'Sí, en el menú de ejemplo hay chocolate, chai, té de hierbas, limonada de jengibre y matcha. Filtra por «Sin café» en el menú.' },
  { q: '¿Qué hago si tengo alergias?', a: 'Una cafetería real debe informar sus ingredientes y avisar de posibles trazas de alérgenos. Este menú es de ejemplo y no declara ingredientes ni alérgenos: no lo uses para decidir qué comer.' },
  { q: '¿Cuál es el horario?', a: 'Ejemplo: lunes a viernes de 7:00 a 20:00 h, sábado de 8:00 a 21:00 h y domingo de 8:00 a 15:00 h.' },
  { q: '¿Dónde están?', a: `En ${ADDRESS.street}, ${ADDRESS.city}. Es una dirección ficticia: no hay ninguna cafetería ahí.` },
];

const id = (site: string, f: string) => `${site}${BASE}#${f}`;
const SECTIONS = cats.map((c) => ({ ...c, items: items.filter((i) => i.cat === c.key) }));

const menuNode = (site: string) => ({
  '@type': 'Menu',
  '@id': id(site, 'menu'),
  name: `Menú de ${SITE_NAME} (ejemplo)`,
  inLanguage: 'es-MX',
  url: `${site}${BASE}/menu`,
  hasMenuSection: SECTIONS.map((s) => ({
    '@type': 'MenuSection',
    name: s.name,
    hasMenuItem: s.items.map((i) => ({
      '@type': 'MenuItem',
      name: i.name,
      description: i.text,
      offers: { '@type': 'Offer', price: i.price, priceCurrency: 'MXN' },
    })),
  })),
});

export const orgJsonLd = (site: string) => ({
  '@context': 'https://schema.org',
  '@type': 'CafeOrCoffeeShop',
  '@id': id(site, 'org'),
  name: SITE_NAME,
  description: 'Cafetería de especialidad ficticia. Sitio de muestra: no existe ni sirve nada.',
  url: `${site}${BASE}`,
  telephone: '+520000000000',
  servesCuisine: ['Café', 'Panadería'],
  priceRange: priceRange(),
  currenciesAccepted: 'MXN',
  address: { '@type': 'PostalAddress', streetAddress: ADDRESS.street, addressLocality: ADDRESS.city, postalCode: ADDRESS.zip, addressCountry: 'MX' },
  areaServed: 'MX',
  openingHoursSpecification: HOURS.map((h) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: h.dow, opens: h.opens, closes: h.closes })),
  hasMenu: { '@id': id(site, 'menu') },
});

export const menuJsonLd = (site: string) => ({
  '@context': 'https://schema.org',
  '@graph': [{ '@type': 'CafeOrCoffeeShop', '@id': id(site, 'org'), name: SITE_NAME, url: `${site}${BASE}`, hasMenu: { '@id': id(site, 'menu') } }, menuNode(site)],
});

export const faqJsonLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
});

export const llmsTxt = (site: string) => `# ${SITE_NAME}
> EJEMPLO: sitio de muestra de J. Muñoz Robles. ${SITE_NAME} es una cafetería de especialidad ficticia. No existe ni sirve nada; sirve para enseñar qué contiene un llms.txt. Productos, precios, horarios, testimonios, teléfono y dirección son inventados.

## Qué es
- Menú de ${items.length} productos de ejemplo en ${cats.length} categorías: ${cats.map((c) => c.name).join(', ')}.
- Precios de ejemplo, siempre con código de moneda (${priceRange()}).
- Pedido para recoger simulado: no envía ni guarda datos, no cobra.
- Horario de ejemplo: ${HOURS.map((h) => `${h.days} ${h.text}`).join('; ')}.

## Páginas
- [Inicio](${site}${BASE}): propuesta, destacados, horario y ubicación de ejemplo, testimonios de ejemplo y preguntas frecuentes.
- [Menú](${site}${BASE}/menu): productos con filtro por categoría y precios de ejemplo.
- [Pedido para recoger (simulado)](${site}${BASE}/pedido): productos, hora de recogida y resumen.

## Datos estructurados
- CafeOrCoffeeShop con hasMenu y FAQPage (JSON-LD, schema.org) en el inicio; Menu con MenuSection y MenuItem en /menu.

## Preguntas frecuentes
${faq.map((f) => `- ${f.q} ${f.a}`).join('\n')}
`;
