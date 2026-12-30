/**
 * Helyx, la gata de Mr. Jalil: reglas sin DOM (qué mira y cuánto se asoma).
 * El dibujo y los eventos viven en src/scripts/helyx.ts. Todo se mide en la rejilla de 192 de sus poses:
 * piso en la fila 171, centro del cuerpo en la columna 96. Nunca se voltea: el tache es del lado carbón.
 */
export const REJILLA = 192;
/** Poses por segundo de todas sus animaciones. */
export const FPS = 12;
/** La hoja «mirada»: 7 giros (izquierda a derecha) por 5 alturas (arriba a abajo). La 3,2 mira de frente. */
export const GIROS = 7;
export const ALTURAS = 5;
export interface Mirada { g: number; a: number }
export const FRENTE: Mirada = { g: 3, a: 2 };

/** Centro de la cara y caja del cuerpo sentado, en la rejilla. */
export const CARA = { x: 89, y: 114 } as const;
export const CUERPO = { x0: 46, y0: 70, x1: 174, y1: 172 } as const;
export const OREJAS = { x0: 54, y0: 70, x1: 129, y1: 94 } as const;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Hacia dónde mira para ver un punto que está a (dx, dy) px de su cara. Cerca gira poco; lejos, todo. */
export function haciaDonde(dx: number, dy: number, alcance = 240): Mirada {
  const d = Math.hypot(dx, dy);
  if (d < 1) return FRENTE;
  const m = Math.min(1, d / alcance);
  return { g: 3 + Math.round((dx / d) * 3 * m), a: 2 + Math.round((dy / d) * 2 * m) };
}

/** Un paso de la cabeza: a lo mucho una casilla por pose, para que gire y no brinque. */
export function paso(de: Mirada, a: Mirada): Mirada {
  return { g: de.g + Math.sign(a.g - de.g), a: de.a + Math.sign(a.a - de.a) };
}
export const igual = (p: Mirada, q: Mirada) => p.g === q.g && p.a === q.a;
export const poseMirada = (m: Mirada) => m.a * GIROS + m.g;

/** Atrapar el cursor: qué pata (lado de la pantalla: izquierda la crema, derecha la carbón) y a qué altura. */
export type Lado = 'izq' | 'der';
export type Altura = 'baja' | 'media' | 'alta';
export interface Zona { lado: Lado; altura: Altura }
/** Hasta dónde le interesa atraparlo, en la rejilla. Más lejos solo lo mira. */
export const ALCANCE = { x0: 20, y0: 48, x1: 178, y1: 190 } as const;
const MEDIO = 96;
const ALTA_MEDIA = 106;
const MEDIA_BAJA = 148;
const MARGEN = 7;
/** Zona del cursor en (x, y) de la rejilla. Cerca de una frontera se queda con la de `antes`, para no brincar entre dos. */
export function zonaPara(x: number, y: number, antes: Zona | null = null): Zona | null {
  if (x < ALCANCE.x0 || x > ALCANCE.x1 || y < ALCANCE.y0 || y > ALCANCE.y1) return null;
  const m = MEDIO + (antes ? (antes.lado === 'izq' ? MARGEN : -MARGEN) : 0);
  const am = ALTA_MEDIA + (antes ? (antes.altura === 'alta' ? MARGEN : -MARGEN) : 0);
  const mb = MEDIA_BAJA + (antes ? (antes.altura === 'baja' ? -MARGEN : MARGEN) : 0);
  return { lado: x < m ? 'izq' : 'der', altura: y < am ? 'alta' : y < mb ? 'media' : 'baja' };
}

/**
 * Cuánto se deja ver. `entera`: sentada, si no tapa nada. `asomada`: orejas y ojos, mientras la página se mueve.
 * `orejas`: solo las puntas, si debajo hay texto o botones. `fuera`: nada, si hasta las orejas taparían letras o si
 * taparía lo que tiene el foco.
 */
export type Vista = 'entera' | 'asomada' | 'orejas' | 'fuera';
/** Fila de la rejilla que queda en el borde de la ventana en cada vista (la entera muestra hasta la 190). */
export const FILA: Record<Vista, number> = { entera: 190, asomada: 126, orejas: 94, fuera: 60 };

export interface Situacion { tapa: boolean; tapaOrejas: boolean; tapaFoco: boolean; moviendo: boolean; jugando: boolean }
export function vistaPara(s: Situacion): Vista {
  if (s.tapaFoco) return 'fuera';
  if (!s.tapa || s.jugando) return 'entera';
  if (s.moviendo) return 'asomada';
  return s.tapaOrejas ? 'fuera' : 'orejas';
}

/** Tamaño en px CSS por pixel de la rejilla: cabe en el margen de la página si se puede; en pantallas angostas, chica. */
export function escala(ancho: number, contenido = 1152): number {
  if (ancho < 768) return 0.7;
  return clamp((ancho - contenido) / 2 / 134, 0.75, 1);
}

/** Cuánto estirar la caída para que empiece fuera de la ventana: las hojas la traen de 300 px de la rejilla. */
export const estiraCaida = (alto: number, s: number): number => Math.max(1, alto / (300 * s));

export const GUARDADO = 'mrjalil:helyx';
type Almacen = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
export function escondida(s: Almacen | null): boolean {
  try { return s?.getItem(GUARDADO) === 'off'; } catch { return false; }
}
export function guardaEscondida(s: Almacen | null, v: boolean): void {
  try { if (v) s?.setItem(GUARDADO, 'off'); else s?.removeItem(GUARDADO); } catch { /* sin almacenamiento: dura esta página */ }
}
