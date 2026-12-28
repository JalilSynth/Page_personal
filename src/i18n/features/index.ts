/**
 * Textos de Inmuebles dinámicos, Inkeleon y Lever en los idiomas añadidos el 2026-12-27, un archivo por idioma.
 * Los tipos salen de los módulos originales: si falta una clave, `astro check` falla.
 */
import type { InmueblesCopy } from '../inmuebles';
import type { InkeleonTexts } from '../inkeleon';
import type { LeverText } from '../lever';
import { zh } from './zh';
import { ja } from './ja';
import { ar } from './ar';
import { hi } from './hi';
import { id } from './id';
import { ru } from './ru';

export interface FeatureTexts { inmuebles: InmueblesCopy; inkeleon: InkeleonTexts; lever: LeverText }

const all = { zh, ja, ar, hi, id, ru };
type NewLang = keyof typeof all;
/** Una de las tres familias de textos, por idioma: { zh, ja, ar, hi, id, ru }. */
export const feature = <K extends keyof FeatureTexts>(k: K) =>
  Object.fromEntries(Object.entries(all).map(([l, t]) => [l, t[k]])) as Record<NewLang, FeatureTexts[K]>;
