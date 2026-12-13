/**
 * Velocidad del reloj del hero (pedido de Jalil, 2026-12-13): la base es 1 día terrestre = 10 s
 * (DAY_SECONDS de orbits.ts) y el visitante la sube o la baja por pasos, entre un mínimo y un máximo.
 * Cada paso son los segundos reales que dura un día terrestre en pantalla.
 */
import { DAY_SECONDS } from './orbits';

/** Segundos por día terrestre, del más lento (mínimo, ×0.1) al más rápido (máximo, ×20). */
export const DAY_STEPS = [100, 50, 20, 10, 5, 2, 1, 0.5] as const;
export const BASE_STEP = DAY_STEPS.indexOf(DAY_SECONDS as (typeof DAY_STEPS)[number]);

/** Paso válido más cercano (acota a [0, último]). */
export const clampStep = (i: number) => Math.min(DAY_STEPS.length - 1, Math.max(0, Math.round(i)));
/** Factor sobre la base: 1 = 1 día en 10 s; 2 = 1 día en 5 s. */
export const speedFactor = (i: number) => DAY_SECONDS / DAY_STEPS[clampStep(i)]!;
export const isMin = (i: number) => clampStep(i) === 0;
export const isMax = (i: number) => clampStep(i) === DAY_STEPS.length - 1;
