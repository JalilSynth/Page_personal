/**
 * «Umbral Nori» (marca ficticia, sitio de muestra): sushi de autor. Carta completa con precios de ejemplo
 * en MXN y alérgenos. Cada platillo trae sus capas (de arriba abajo) para la vista explosionada; las
 * ilustraciones son provisionales, hechas por código (src/lib/umbral-nori-art.ts), hasta que se aprueben
 * los recortes generados.
 */
export const SITE_NAME = 'Umbral Nori';
export const BASE = '/es/muestras/umbral-nori';

export type Allergen = 'pescado' | 'mariscos' | 'gluten' | 'lacteos' | 'soya' | 'ajonjoli' | 'huevo';
export const ALLERGENS: Record<Allergen, string> = {
  pescado: 'Pescado', mariscos: 'Mariscos', gluten: 'Gluten', lacteos: 'Lácteos', soya: 'Soya', ajonjoli: 'Ajonjolí', huevo: 'Huevo',
};
export const RAW_NOTICE =
  'Consumir pescados o mariscos crudos o poco cocidos aumenta el riesgo de enfermedades transmitidas por alimentos, en especial si tienes alguna condición médica.';

/** Tipo de capa: decide el dibujo provisional. */
export type LayerKind =
  | 'topping-fish' | 'topping-avocado' | 'topping-sear' | 'sauce' | 'seeds' | 'tempura' | 'nori' | 'rice' | 'filling'
  | 'shrimp' | 'batter' | 'squid' | 'skewer' | 'cheese' | 'panko' | 'herb' | 'citrus' | 'mochi' | 'cream';

export interface Layer { kind: LayerKind; label: string; detail: string; color: string; accent?: string }
export type Category = 'rollos' | 'entradas' | 'postres';
export interface Dish {
  id: string;
  cat: Category;
  /** Solo rollos: tempura o crudo. */
  style?: 'tempura' | 'crudo';
  name: string;
  desc: string;
  price: number;
  /** Precio por pieza, cuando aplica (mochis). */
  unit?: string;
  allergens: Allergen[];
  raw: boolean;
  layers: Layer[];
}

const FISH = { salmon: '#f08a5d', tuna: '#c2324b', hamachi: '#f3c7a6', crab: '#f6b7a0' };

export const dishes: Dish[] = [
  // ---------- rollos en tempura ----------
  {
    id: 'brasa-lenta', cat: 'rollos', style: 'tempura', name: 'Brasa Lenta', price: 215, raw: false,
    desc: 'Camarón en tempura, queso crema y aguacate; por fuera, empanizado dorado, glaseado de anguila y ajonjolí tostado.',
    allergens: ['mariscos', 'gluten', 'lacteos', 'soya', 'ajonjoli', 'huevo'],
    layers: [
      { kind: 'seeds', label: 'Ajonjolí tostado', detail: 'Blanco, tostado al momento', color: '#efe2c4' },
      { kind: 'sauce', label: 'Glaseado de anguila', detail: 'Soya, mirin y azúcar mascabado', color: '#4a2412' },
      { kind: 'tempura', label: 'Empanizado tempura', detail: 'Harina de trigo y agua mineral helada', color: '#e2a64b' },
      { kind: 'rice', label: 'Arroz', detail: 'Grano corto con vinagre de arroz', color: '#f6f1e6' },
      { kind: 'nori', label: 'Nori', detail: 'Alga tostada', color: '#1f2b22' },
      { kind: 'filling', label: 'Relleno', detail: 'Camarón tempura, queso crema y aguacate', color: '#f29a6b', accent: '#9bc06a' },
    ],
  },
  {
    id: 'volcan-de-medianoche', cat: 'rollos', style: 'tempura', name: 'Volcán de Medianoche', price: 235, raw: false,
    desc: 'Cangrejo, pepino y queso crema, empanizado y coronado con mayonesa picante gratinada y cebollín.',
    allergens: ['mariscos', 'gluten', 'lacteos', 'soya', 'huevo'],
    layers: [
      { kind: 'herb', label: 'Cebollín', detail: 'Picado fino', color: '#6fae4a' },
      { kind: 'sauce', label: 'Mayonesa picante gratinada', detail: 'Mayonesa, sriracha y masago', color: '#ef7d3c' },
      { kind: 'tempura', label: 'Empanizado tempura', detail: 'Harina de trigo y agua mineral helada', color: '#e2a64b' },
      { kind: 'rice', label: 'Arroz', detail: 'Grano corto con vinagre de arroz', color: '#f6f1e6' },
      { kind: 'nori', label: 'Nori', detail: 'Alga tostada', color: '#1f2b22' },
      { kind: 'filling', label: 'Relleno', detail: 'Cangrejo, pepino y queso crema', color: FISH.crab, accent: '#8fc27a' },
    ],
  },
  {
    id: 'raiz-dorada', cat: 'rollos', style: 'tempura', name: 'Raíz Dorada', price: 205, raw: false,
    desc: 'Salmón horneado y camote en tempura, con aderezo de chipotle y hojuelas de camote crujiente.',
    allergens: ['pescado', 'gluten', 'soya', 'huevo', 'ajonjoli'],
    layers: [
      { kind: 'seeds', label: 'Camote crujiente', detail: 'Hojuelas fritas', color: '#e8a24a' },
      { kind: 'sauce', label: 'Aderezo de chipotle', detail: 'Mayonesa y chipotle ahumado', color: '#b8461f' },
      { kind: 'tempura', label: 'Empanizado tempura', detail: 'Harina de trigo y agua mineral helada', color: '#e2a64b' },
      { kind: 'rice', label: 'Arroz', detail: 'Grano corto con vinagre de arroz y ajonjolí', color: '#f6f1e6' },
      { kind: 'nori', label: 'Nori', detail: 'Alga tostada', color: '#1f2b22' },
      { kind: 'filling', label: 'Relleno', detail: 'Salmón horneado y camote en tempura', color: '#f0a070', accent: '#e8862e' },
    ],
  },
  // ---------- rollos crudos ----------
  {
    id: 'marea-alta', cat: 'rollos', style: 'crudo', name: 'Marea Alta', price: 245, raw: true,
    desc: 'Atún y pepino por dentro; por fuera, láminas de salmón, ponzu de naranja agria y ajonjolí negro.',
    allergens: ['pescado', 'soya', 'ajonjoli'],
    layers: [
      { kind: 'seeds', label: 'Ajonjolí negro', detail: 'Tostado', color: '#2a2a2a' },
      { kind: 'sauce', label: 'Ponzu de naranja agria', detail: 'Soya y cítricos de Yucatán', color: '#a8611d' },
      { kind: 'topping-fish', label: 'Salmón fresco', detail: 'Láminas finas, crudo', color: FISH.salmon, accent: '#fbd3bf' },
      { kind: 'rice', label: 'Arroz', detail: 'Grano corto con vinagre de arroz', color: '#f6f1e6' },
      { kind: 'nori', label: 'Nori', detail: 'Alga tostada', color: '#1f2b22' },
      { kind: 'filling', label: 'Relleno', detail: 'Atún fresco y pepino', color: FISH.tuna, accent: '#8fc27a' },
    ],
  },
  {
    id: 'umbral', cat: 'rollos', style: 'crudo', name: 'Umbral', price: 265, raw: true,
    desc: 'El de la casa: hamachi y aguacate, cubierto de hamachi, ponzu cítrico y rodajas de chile serrano.',
    allergens: ['pescado', 'soya'],
    layers: [
      { kind: 'herb', label: 'Chile serrano', detail: 'Rodajas finas', color: '#3f8f3a' },
      { kind: 'sauce', label: 'Ponzu cítrico', detail: 'Soya, limón y yuzu', color: '#9a5a1c' },
      { kind: 'topping-fish', label: 'Hamachi', detail: 'Láminas finas, crudo', color: FISH.hamachi, accent: '#f9e3d2' },
      { kind: 'rice', label: 'Arroz', detail: 'Grano corto con vinagre de arroz', color: '#f6f1e6' },
      { kind: 'nori', label: 'Nori', detail: 'Alga tostada', color: '#1f2b22' },
      { kind: 'filling', label: 'Relleno', detail: 'Hamachi y aguacate', color: FISH.hamachi, accent: '#9bc06a' },
    ],
  },
  {
    id: 'bosque-de-algas', cat: 'rollos', style: 'crudo', name: 'Bosque de Algas', price: 225, raw: true,
    desc: 'Salmón y mango por dentro, aguacate por fuera y furikake de la casa con alga y ajonjolí.',
    allergens: ['pescado', 'soya', 'ajonjoli'],
    layers: [
      { kind: 'seeds', label: 'Furikake', detail: 'Alga, ajonjolí y sal', color: '#3d4a2c' },
      { kind: 'sauce', label: 'Soya dulce', detail: 'Reducción de soya', color: '#3c1f12' },
      { kind: 'topping-avocado', label: 'Aguacate', detail: 'Láminas finas', color: '#a9c46c', accent: '#dbe8a6' },
      { kind: 'rice', label: 'Arroz', detail: 'Grano corto con vinagre de arroz', color: '#f6f1e6' },
      { kind: 'nori', label: 'Nori', detail: 'Alga tostada', color: '#1f2b22' },
      { kind: 'filling', label: 'Relleno', detail: 'Salmón fresco y mango', color: FISH.salmon, accent: '#f5c04a' },
    ],
  },
  // ---------- entradas ----------
  {
    id: 'camarones-roca', cat: 'entradas', name: 'Camarones Roca', price: 175, raw: false,
    desc: 'Camarones en tempura bañados en salsa roca cremosa y picosita, con cebollín.',
    allergens: ['mariscos', 'gluten', 'huevo', 'soya'],
    layers: [
      { kind: 'herb', label: 'Cebollín', detail: 'Picado fino', color: '#6fae4a' },
      { kind: 'sauce', label: 'Salsa roca', detail: 'Mayonesa, chile dulce y sriracha', color: '#f08a4b' },
      { kind: 'batter', label: 'Tempura', detail: 'Empanizado ligero de trigo', color: '#e7b05a' },
      { kind: 'shrimp', label: 'Camarón', detail: 'Camarón mediano, pelado', color: '#f39a70', accent: '#ffd0b8' },
    ],
  },
  {
    id: 'baby-squids', cat: 'entradas', name: 'Baby Squids', price: 165, raw: false,
    desc: 'Calamares pequeños crujientes con alioli de limón real y ralladura de cítricos.',
    allergens: ['mariscos', 'gluten', 'huevo'],
    layers: [
      { kind: 'citrus', label: 'Limón real', detail: 'Ralladura y gajo', color: '#e8d24a' },
      { kind: 'sauce', label: 'Alioli de limón', detail: 'Huevo, ajo y limón', color: '#efe3b0' },
      { kind: 'batter', label: 'Empanizado', detail: 'Harina de trigo y fécula', color: '#d9a253' },
      { kind: 'squid', label: 'Calamar', detail: 'Baby squid entero', color: '#f3e6dc', accent: '#c99a8a' },
    ],
  },
  {
    id: 'kushiage-de-queso', cat: 'entradas', name: 'Kushiage de Queso', price: 145, raw: false,
    desc: 'Brochetas de queso fresco empanizadas en panko, con salsa tonkatsu de la casa.',
    allergens: ['lacteos', 'gluten', 'huevo', 'soya'],
    layers: [
      { kind: 'sauce', label: 'Salsa tonkatsu', detail: 'Soya, fruta y especias', color: '#5a2a14' },
      { kind: 'panko', label: 'Panko', detail: 'Pan japonés de trigo', color: '#e9c27a' },
      { kind: 'cheese', label: 'Queso', detail: 'Queso fresco de vaca', color: '#f7f1d8' },
      { kind: 'skewer', label: 'Brocheta', detail: 'Bambú', color: '#c9a36a' },
    ],
  },
  // ---------- postres ----------
  ...([
    ['mochi-maracuya', 'Maracuyá', 'Masa de arroz rosa pálido con crema de maracuyá.', '#f6dfe4', '#f2b833', ['lacteos']],
    ['mochi-matcha', 'Matcha', 'Masa de arroz verde con helado de té matcha.', '#cfe3b5', '#7da352', ['lacteos']],
    ['mochi-fresa', 'Fresa', 'Masa de arroz blanca con fresa entera y crema.', '#fbf3f0', '#d8354a', ['lacteos']],
    ['mochi-ajonjoli', 'Ajonjolí negro', 'Masa de arroz gris con pasta de ajonjolí negro.', '#d9d6d2', '#2c2a2a', ['ajonjoli']],
  ] as const).map(([id, flavor, desc, dough, fill, al]): Dish => ({
    id, cat: 'postres', name: `Mochi de ${flavor}`, price: 55, unit: 'pieza', raw: false, desc,
    allergens: [...al] as Allergen[],
    layers: [
      // de arriba abajo: el relleno sube y la masa baja en la vista explosionada
      { kind: 'cream', label: 'Relleno', detail: desc.split(' con ')[1]!.replace(/\.$/, ''), color: fill },
      { kind: 'mochi', label: 'Masa de mochi', detail: 'Arroz glutinoso (sin gluten) y azúcar', color: dough },
    ],
  })),
];

export const CATS: { id: Category; label: string }[] = [
  { id: 'rollos', label: 'Rollos' },
  { id: 'entradas', label: 'Entradas' },
  { id: 'postres', label: 'Postres' },
];

export const mxn = (n: number) => `$${n.toLocaleString('es-MX')} MXN`;
