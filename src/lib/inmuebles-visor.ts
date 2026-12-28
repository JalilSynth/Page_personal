/**
 * Lógica pura del visor de «Inmuebles dinámicos» (sin three ni DOM), para probarla con Vitest.
 * La usa src/scene/inmuebles-visor.ts.
 */

export type Speed = 1 | 2 | 4;
/** Shift: x1 → x2 → x4 → x1. */
export const nextSpeed = (v: Speed): Speed => (v === 1 ? 2 : v === 2 ? 4 : 1);

/** Rellena «{clave}» con los valores dados; las claves que faltan se dejan tal cual. */
export const fill = (tpl: string, vars: Record<string, string | number>): string =>
  tpl.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));

/**
 * Traduce el nombre de una habitación de recorrido.json («Recámara 1 (16 m²)») con un mapa de
 * prefijos en español → idioma. Conserva el número y el área. Si no hay prefijo conocido, lo deja igual.
 */
export function roomName(nombre: string, map: Record<string, string>): string {
  // Primero los prefijos más largos, para que «Sala comedor» gane a un hipotético «Sala».
  for (const es of Object.keys(map).sort((a, b) => b.length - a.length)) {
    if (nombre === es || nombre.startsWith(`${es} `)) {
      const name = map[es]!;
      const rest = nombre.slice(es.length);
      // En árabe la unidad también va en árabe: «m²» en letras latinas quedaría antes de la cifra.
      return name + (/[\u0600-\u06ff]/.test(name) ? rest.replace(' m²', ' م²') : rest);
    }
  }
  return nombre;
}

export interface Stick { x: number; y: number; mag: number }
/**
 * Joystick: desplazamiento del dedo (px, y hacia abajo) respecto al centro de la base → vector en el
 * círculo unitario. `x` derecha, `y` adelante (dedo hacia arriba = adelante). Zona muerta para que
 * apoyar el dedo no mueva la cámara; fuera de ella la magnitud se reescala a 0–1.
 */
export function stickVector(dx: number, dy: number, radius: number, dead = 0.12): Stick {
  if (radius <= 0) return { x: 0, y: 0, mag: 0 };
  const len = Math.hypot(dx, dy);
  const r = Math.min(len / radius, 1);
  if (r <= dead || len === 0) return { x: 0, y: 0, mag: 0 };
  const mag = (r - dead) / (1 - dead);
  return { x: (dx / len) * mag, y: (-dy / len) * mag, mag };
}

/** Posición del pomo del joystick, limitada al radio de la base. */
export function knobOffset(dx: number, dy: number, radius: number): [number, number] {
  const len = Math.hypot(dx, dy);
  if (len <= radius || len === 0) return [dx, dy];
  return [(dx / len) * radius, (dy / len) * radius];
}

const PITCH_MAX = Math.PI / 2 - 0.05;
/** Arrastre para mirar: px → giro (yaw) e inclinación (pitch) en radianes, con el pitch limitado. */
export function look(yaw: number, pitch: number, dx: number, dy: number, sensitivity = 0.005): { yaw: number; pitch: number } {
  const p = pitch - dy * sensitivity;
  return { yaw: yaw - dx * sensitivity, pitch: Math.max(-PITCH_MAX, Math.min(PITCH_MAX, p)) };
}

export type V3 = readonly [number, number, number];
/**
 * Objeto interactivo al que se apunta: el más cercano y de frente, a menos de `maxDist` m y con el
 * coseno del ángulo con la vista mayor que `minFront`. Devuelve su índice o -1.
 * Mismo criterio que el prototipo (frente / distancia).
 */
export function pickTarget(cam: V3, view: V3, items: readonly V3[], maxDist = 1.6, minFront = 0.6): number {
  const vl = Math.hypot(view[0], view[1], view[2]) || 1;
  let best = 0;
  let idx = -1;
  items.forEach((p, i) => {
    const v = [p[0] - cam[0], p[1] - cam[1], p[2] - cam[2]] as const;
    const d = Math.hypot(v[0], v[1], v[2]);
    if (d > maxDist || d === 0) return;
    const front = (v[0] * view[0] + v[1] * view[1] + v[2] * view[2]) / (d * vl);
    if (front > minFront && front / d > best) {
      best = front / d;
      idx = i;
    }
  });
  return idx;
}

/** Bytes → «1.2» (MB con un decimal) en el formato numérico del idioma. */
export const megabytes = (bytes: number, locale: string): string =>
  new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(bytes / 1048576);

/** Porcentaje entero de avance (0–100), tolerante a totales desconocidos. */
export const percent = (loaded: number, total: number): number => (total > 0 ? Math.max(0, Math.min(100, Math.round((loaded / total) * 100))) : 0);

// ---------- doble toque ----------

export interface Tap { x: number; y: number; t: number }
/** Un toque: el dedo casi no se movió (≤ `maxMove` px) y se levantó pronto (≤ `maxMs`). */
export const isTap = (moved: number, ms: number, maxMove = 12, maxMs = 350): boolean => moved <= maxMove && ms <= maxMs;
/** Dos toques seguidos, cerca uno del otro, cuentan como doble toque. */
export const isDoubleTap = (prev: Tap | null, cur: Tap, maxGap = 380, maxDist = 48): boolean =>
  !!prev && cur.t - prev.t <= maxGap && cur.t >= prev.t && Math.hypot(cur.x - prev.x, cur.y - prev.y) <= maxDist;

/**
 * Qué accionar con un doble toque: el objeto interactivo con menor puntaje, donde el puntaje es el menor entre
 * la distancia en pantalla al toque (en unidades de `maxPx`) y la distancia en metros del punto tocado al objeto
 * (en unidades de `maxHit`). Solo cuenta si está a menos de `maxDist` m de la cámara y no queda tapado
 * (`occluded`). Devuelve el índice o -1.
 */
export function pickTapTarget(
  items: readonly { screen: [number, number] | null; dist: number; hitDist: number; occluded: boolean }[],
  tap: [number, number],
  maxPx = 64, maxHit = 1, maxDist = 7,
): number {
  let best = 1;
  let idx = -1;
  items.forEach((it, i) => {
    if (it.dist > maxDist || it.occluded) return;
    const sd = it.screen ? Math.hypot(it.screen[0] - tap[0], it.screen[1] - tap[1]) / maxPx : Infinity;
    const score = Math.min(sd, it.hitDist / maxHit);
    if (score < best) { best = score; idx = i; }
  });
  return idx;
}

/** Avance suave hacia un destino en el plano: rápido lejos, frena al llegar. Devuelve el paso en metros. */
export const approachStep = (dist: number, dt: number, speed: number): number =>
  Math.min(dist, Math.max(0.7, Math.min(dist * 2.4, 3.2)) * speed * dt);
