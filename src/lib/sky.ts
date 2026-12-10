/**
 * Datos del póster del hero, calculados en el build (cero JS en el cliente).
 * La versión three.js de la fase 1 reutiliza estas mismas funciones.
 * Las estrellas ya no salen de aquí (2026-12-10): el fondo es el cielo real
 * de la NASA (src/lib/celestial.ts, src/scene/skymap.ts).
 */

/** PRNG mulberry32: misma semilla, mismo cielo en cada visita. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Longitud media heliocéntrica (grados) por planeta: L = L0 + n·d, con d días
 * desde J2000.0. Elementos medios de Standish (JPL, válidos 1800–2050).
 * Aproximación de órbita circular: basta para colocar los planetas en el plano.
 */
const MEAN: Record<string, [number, number]> = {
  mercury: [252.25084, 4.09233445],
  venus: [181.97973, 1.60213034],
  earth: [100.46435, 0.9856091],
  mars: [355.45332, 0.52403304],
  jupiter: [34.40438, 0.08308676],
  // Saturno, Urano y Neptuno: Standish (JPL), tabla 1 (1800–2050), L0 y tasa por siglo / 36525.
  saturn: [49.95424423, 0.0334700513],
  uranus: [313.23810451, 0.0117311986],
  neptune: [304.87997031, 0.0059810939],
};

export const AU: Record<string, number> = {
  mercury: 0.387,
  venus: 0.723,
  earth: 1,
  mars: 1.524,
  jupiter: 5.203,
  saturn: 9.537,
  uranus: 19.19,
  neptune: 30.07,
};

export function daysSinceJ2000(date: Date): number {
  return (date.getTime() - Date.UTC(2000, 0, 1, 12)) / 86_400_000;
}

export function meanLongitude(planet: keyof typeof MEAN, date: Date): number {
  const [l0, n] = MEAN[planet]!;
  const L = (l0 + n * daysSinceJ2000(date)) % 360;
  return L < 0 ? L + 360 : L;
}

/** Distancias comprimidas, declaradas en la spec: r = 6·UA^0.55. */
export const compressR = (au: number) => 6 * au ** 0.55;
