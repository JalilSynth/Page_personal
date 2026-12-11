/**
 * Fondo de las secciones (2026-12-11): la parte pura y probable del cielo que sigue
 * detrás del contenido. Sin DOM: estrellas por capa, desplazamiento de parallax con
 * mosaico sin costura y el calendario de estrellas fugaces.
 *
 * Las capas son mosaicos de periodo `h` (el alto de la ventana): una estrella que cae
 * cerca del borde se dibuja también del otro lado, así que trasladar la capa
 * `offset(scroll) mod h` nunca deja ver la costura.
 */
/**
 * PRNG mulberry32, copia del de ./sky a propósito: importarlo de allá sacaba `sky` del chunk
 * del hero a uno compartido (una petición más en la cadena del hero, peor en Lighthouse).
 */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Star { x: number; y: number; r: number; a: number; warm: boolean }

/** Capas de lejos a cerca: más estrellas y más tenues atrás, pocas y más brillantes adelante. */
export const LAYERS = [
  { density: 1 / 2600, rMin: 0.35, rMax: 0.7, aMin: 0.18, aMax: 0.45, speed: 0.04 },
  { density: 1 / 9000, rMin: 0.5, rMax: 1.0, aMin: 0.3, aMax: 0.65, speed: 0.09 },
  { density: 1 / 42000, rMin: 0.8, rMax: 1.4, aMin: 0.5, aMax: 0.85, speed: 0.16 },
] as const;

/** Estrellas de una capa para un mosaico w×h (px CSS). Determinista por semilla. */
export function layerStars(w: number, h: number, layer: number, seed = 7): Star[] {
  const L = LAYERS[layer];
  if (!L || w <= 0 || h <= 0) return [];
  const r = rng(seed * 31 + layer * 977);
  const n = Math.round(w * h * L.density);
  const out: Star[] = [];
  for (let i = 0; i < n; i++) {
    // Sesgo hacia lo tenue: casi todas las estrellas visibles son débiles.
    const k = r() ** 2.2;
    out.push({
      x: r() * w,
      y: r() * h,
      r: L.rMin + (L.rMax - L.rMin) * k,
      a: L.aMin + (L.aMax - L.aMin) * k,
      warm: r() < 0.22,
    });
  }
  return out;
}

/** Copias de una estrella que tocan el mosaico [0,h): la misma y, si roza un borde, su gemela. */
export function wrapCopies(y: number, r: number, h: number): number[] {
  const ys = [y];
  if (y - r < 0) ys.push(y + h);
  if (y + r > h) ys.push(y - h);
  return ys;
}

/** Traslación vertical (px, ≤ 0) de una capa de mosaico para un scroll dado. */
export function tileOffset(scrollY: number, speed: number, h: number): number {
  if (h <= 0) return 0;
  const d = (Math.max(0, scrollY) * speed) % h;
  return d === 0 ? 0 : -d;
}

/**
 * Traslación de la capa del cielo (una imagen, no un mosaico): recorre `extra` px a lo
 * largo de toda la página, para que nunca se acabe aunque la página sea muy larga.
 */
export function skyOffset(scrollY: number, maxScroll: number, extra: number): number {
  if (maxScroll <= 0 || extra <= 0) return 0;
  const p = Math.min(1, Math.max(0, scrollY / maxScroll));
  return -p * extra;
}

export interface Meteor { x: number; y: number; angle: number; len: number; dur: number }

/** Estrellas fugaces: raras (la primera a los 8–15 s, luego cada 35–90 s). Tiempos en segundos. */
export const METEOR = { first: [8, 15], every: [35, 90], dur: [0.6, 1.1] } as const;

export function createMeteors(seed = 3) {
  const r = rng(seed);
  const span = (a: readonly [number, number]) => a[0] + (a[1] - a[0]) * r();
  let due = span(METEOR.first);
  return {
    /** Siguiente momento programado. */
    get due() { return due; },
    /** Si toca, devuelve una fugaz (posiciones 0–1 de la ventana) y programa la siguiente. */
    poll(t: number): Meteor | null {
      if (t < due) return null;
      due = t + span(METEOR.every);
      // Nace en la mitad de arriba y cruza en diagonal hacia abajo, a la izquierda o a la derecha.
      const left = r() < 0.5;
      return {
        x: 0.15 + r() * 0.7,
        y: 0.05 + r() * 0.4,
        angle: (left ? 180 - 28 : 28) + (r() - 0.5) * 16,
        len: 0.12 + r() * 0.1,
        dur: span(METEOR.dur),
      };
    },
  };
}

/** Modo estático: sin animación para reduced-motion, ahorro de datos o equipos modestos. */
export function staticMode(o: { reducedMotion: boolean; saveData?: boolean | undefined; cores?: number | undefined; memory?: number | undefined }): boolean {
  if (o.reducedMotion || o.saveData) return true;
  if (o.cores !== undefined && o.cores <= 2) return true;
  if (o.memory !== undefined && o.memory <= 2) return true;
  return false;
}
