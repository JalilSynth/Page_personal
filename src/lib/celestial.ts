/**
 * Orientación del cielo real del hero (NASA SVS Deep Star Maps 2020, ICRF/J2000).
 * Sin three.js: lo usan la escena, las pruebas y el script de bake
 * (`scripts/sky/bake.py` replica estas mismas fórmulas).
 *
 * Cadena: ecuatorial (α, δ) → eclíptica (λ, β) → escena.
 *   - Eclíptica: rotación sobre el eje x (punto vernal) por la oblicuidad ε.
 *   - Escena: plano de los planetas en XZ y la longitud en θ = −(λ − camLon)
 *     (`orbitAngle` de orbits.ts), con x = sin θ, z = cos θ. La cámara mira
 *     desde el sur de la eclíptica, así que el polo norte de la eclíptica es −Y.
 *     La matriz es una rotación propia (det = +1): el cielo no sale en espejo.
 */

/** Oblicuidad de la eclíptica en J2000 (IAU 2006: 84381.406″). */
export const OBLIQUITY_DEG = 84381.406 / 3600;

export type Vec3 = [number, number, number];
/** Matriz 3×3 por filas. */
export type Mat3 = [number, number, number, number, number, number, number, number, number];

const D = Math.PI / 180;

export const mul = (m: Mat3, v: Vec3): Vec3 => [
  m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
  m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
  m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
];

export const matMul = (a: Mat3, b: Mat3): Mat3 => {
  const r: number[] = [];
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) r.push(a[i * 3]! * b[j]! + a[i * 3 + 1]! * b[3 + j]! + a[i * 3 + 2]! * b[6 + j]!);
  return r as Mat3;
};

export const transpose = (m: Mat3): Mat3 => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];

/** Vector unitario de coordenadas esféricas (grados): x al origen de la longitud, z al polo. */
export const unit = (lonDeg: number, latDeg: number): Vec3 => {
  const l = lonDeg * D, b = latDeg * D;
  return [Math.cos(b) * Math.cos(l), Math.cos(b) * Math.sin(l), Math.sin(b)];
};

/** Inverso de `unit`: [longitud en 0..360, latitud] en grados. */
export const spherical = (v: Vec3): [number, number] => {
  const lon = Math.atan2(v[1], v[0]) / D;
  return [lon < 0 ? lon + 360 : lon, Math.asin(Math.max(-1, Math.min(1, v[2]))) / D];
};

/** Ecuatorial → eclíptica (rotación de +ε sobre x). */
export const equatorialToEcliptic = (epsDeg = OBLIQUITY_DEG): Mat3 => {
  const c = Math.cos(epsDeg * D), s = Math.sin(epsDeg * D);
  return [1, 0, 0, 0, c, s, 0, -s, c];
};

/** Eclíptica → escena para una longitud de cámara `camLonDeg` (la de orbitAngle). */
export const eclipticToScene = (camLonDeg = 0): Mat3 => {
  const c = Math.cos(camLonDeg * D), s = Math.sin(camLonDeg * D);
  return [s, -c, 0, 0, 0, -1, c, s, 0];
};

/** Ecuatorial (ICRF/J2000) → escena. */
export const equatorialToScene = (camLonDeg = 0): Mat3 => matMul(eclipticToScene(camLonDeg), equatorialToEcliptic());

/** (α, δ) en grados → (λ, β) en grados. */
export const toEcliptic = (raDeg: number, decDeg: number): [number, number] => spherical(mul(equatorialToEcliptic(), unit(raDeg, decDeg)));

/** Dirección en la escena de una estrella (α, δ en grados). */
export const starDirection = (raDeg: number, decDeg: number, camLonDeg = 0): Vec3 => mul(equatorialToScene(camLonDeg), unit(raDeg, decDeg));

/**
 * Estrellas brillantes reales (α, δ J2000 en grados, magnitud V). Las novas del
 * hero aparecen sobre una de ellas, en su lugar del mapa.
 */
export const BRIGHT_STARS: { name: string; ra: number; dec: number; mag: number }[] = [
  { name: 'Sirius', ra: 101.2872, dec: -16.7161, mag: -1.46 },
  { name: 'Canopus', ra: 95.9880, dec: -52.6957, mag: -0.74 },
  { name: 'Arcturus', ra: 213.9153, dec: 19.1824, mag: -0.05 },
  { name: 'Vega', ra: 279.2347, dec: 38.7837, mag: 0.03 },
  { name: 'Capella', ra: 79.1723, dec: 45.998, mag: 0.08 },
  { name: 'Rigel', ra: 78.6345, dec: -8.2016, mag: 0.13 },
  { name: 'Procyon', ra: 114.8255, dec: 5.225, mag: 0.34 },
  { name: 'Achernar', ra: 24.4285, dec: -57.2368, mag: 0.46 },
  { name: 'Betelgeuse', ra: 88.7929, dec: 7.4071, mag: 0.5 },
  { name: 'Hadar', ra: 210.9559, dec: -60.373, mag: 0.61 },
  { name: 'Altair', ra: 297.6958, dec: 8.8683, mag: 0.76 },
  { name: 'Acrux', ra: 186.6496, dec: -63.0991, mag: 0.76 },
  { name: 'Aldebaran', ra: 68.9802, dec: 16.5093, mag: 0.86 },
  { name: 'Antares', ra: 247.3519, dec: -26.432, mag: 0.96 },
  { name: 'Spica', ra: 201.2983, dec: -11.1613, mag: 0.97 },
  { name: 'Pollux', ra: 116.3289, dec: 28.0262, mag: 1.14 },
  { name: 'Fomalhaut', ra: 344.4127, dec: -29.6222, mag: 1.16 },
  { name: 'Deneb', ra: 310.358, dec: 45.2803, mag: 1.25 },
  { name: 'Regulus', ra: 152.0929, dec: 11.9672, mag: 1.4 },
  { name: 'Polaris', ra: 37.9546, dec: 89.2641, mag: 1.98 },
];
