/**
 * Reloj y órbitas del sistema solar del hero (fase 1). Sin three.js.
 *
 * Reloj: 1 día terrestre = 10 s (decisión de Jalil, 2026-11-26).
 * Órbitas circulares y coplanares, con períodos reales y longitudes medias
 * reales para la fecha de hoy. Vista desde el sur de la eclíptica: todo gira
 * en sentido horario en pantalla.
 *
 * Fuera de escala, declarado:
 *   - distancias r = 6·UA^0.55 (compressR de sky.ts), tamaños R = 0.14·R⊕^0.55, Sol 1.1;
 *   - el cinturón lejano gira a su ritmo propio (BELT_W0), unas 62 veces más rápido
 *     que el reloj planetario: a su ritmo real (4.4 años en 2.7 UA) tardaría 4.5 h
 *     en dar la vuelta con este reloj y se vería quieto.
 */
import { compressR, daysSinceJ2000 } from './sky';

export const DAY_SECONDS = 10;

export type Look = 'smooth' | 'bands' | 'mottled' | 'earth' | 'mars';
export type PlanetId = 'mercury' | 'venus' | 'earth' | 'mars' | 'jupiter' | 'saturn' | 'uranus' | 'neptune';

export interface Planet {
  id: PlanetId;
  /** Semieje mayor (UA). */
  a: number;
  /** Período orbital (días). */
  P: number;
  /** Longitud media en J2000.0 (grados). */
  L0: number;
  /** Radio (Tierra = 1). */
  R: number;
  /** Día sidéreo (horas); negativo = retrógrado. */
  rot: number;
  /** Inclinación del eje (grados). */
  tilt: number;
  look: Look;
  spot?: boolean;
  ring?: boolean;
}

/** Elementos medios de Standish (JPL) redondeados; radios y días sidéreos de NASA. */
export const PLANETS: Planet[] = [
  { id: 'mercury', a: 0.387, P: 87.969, L0: 252.25, R: 0.383, rot: 1407.6, tilt: 0, look: 'mottled' },
  { id: 'venus', a: 0.723, P: 224.701, L0: 181.98, R: 0.949, rot: -5832.5, tilt: 3, look: 'bands' },
  { id: 'earth', a: 1.0, P: 365.256, L0: 100.46, R: 1.0, rot: 23.934, tilt: 23.4, look: 'earth' },
  { id: 'mars', a: 1.524, P: 686.98, L0: 355.45, R: 0.532, rot: 24.623, tilt: 25.2, look: 'mars' },
  { id: 'jupiter', a: 5.203, P: 4332.59, L0: 34.4, R: 11.21, rot: 9.925, tilt: 3.1, look: 'bands', spot: true },
  { id: 'saturn', a: 9.537, P: 10759.22, L0: 49.94, R: 9.45, rot: 10.656, tilt: 26.7, look: 'bands', ring: true },
  { id: 'uranus', a: 19.19, P: 30688.5, L0: 313.23, R: 4.01, rot: -17.24, tilt: 97.8, look: 'smooth' },
  { id: 'neptune', a: 30.07, P: 60182, L0: 304.88, R: 3.88, rot: 16.11, tilt: 28.3, look: 'bands', spot: true },
];

export const SUN_R = 1.1;
export const SUN_ROT_DAYS = 25.4;
/** Velocidad angular del cinturón lejano en el radio de la cámara (rad/s reales). */
export const BELT_W0 = 0.024;
export const CAM_AU = 2.7;

export const dist = compressR;
export const size = (rEarth: number) => 0.14 * rEarth ** 0.55;

/** Días simulados transcurridos tras `seconds` segundos de reloj. */
export const simDays = (seconds: number) => seconds / DAY_SECONDS;

/** Día juliano relativo a J2000 al arrancar + días simulados. */
export const dayAt = (start: Date, seconds: number) => daysSinceJ2000(start) + simDays(seconds);

/**
 * Ángulo θ de un planeta en la escena (radianes). θ = 0 es el punto de la
 * órbita más cercano a la cámara; θ decrece con el tiempo (sentido horario).
 */
export function orbitAngle(p: Planet, day: number): number {
  return -((p.L0 + (360 * day) / p.P) * Math.PI) / 180;
}

/** Ángulo de giro propio (radianes); los retrógrados giran al revés. */
export function spinAngle(p: Planet, day: number): number {
  return (-2 * Math.PI * day * 24) / p.rot;
}

/** Período orbital en segundos de pantalla. */
export const yearSeconds = (p: Planet) => p.P * DAY_SECONDS;
/** Día sidéreo en segundos de pantalla (con signo). */
export const daySeconds = (p: Planet) => (p.rot / 24) * DAY_SECONDS;
