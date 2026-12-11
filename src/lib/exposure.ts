/**
 * Exposición de los planetas según su distancia al Sol.
 *
 * La luz real cae como 1/a²: Neptuno recibe 1/900 de lo que recibe la Tierra y, con la exposición de
 * la Tierra, se vería negro. Como una cámara que compensa, la escena comprime esa caída a 1/√a
 * (la raíz cuarta de 1/a²): el orden de brillo es el real (los de fuera más oscuros) y todos se ven.
 * Tope de 1.35 para Mercurio y Venus. Tierra = 1.
 */
export const EXPOSURE_POWER = 0.5;
export const EXPOSURE_MAX = 1.35;

export const planetExposure = (aAU: number): number => Math.min(EXPOSURE_MAX, aAU ** -EXPOSURE_POWER);
