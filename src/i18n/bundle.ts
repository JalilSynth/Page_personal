/**
 * Idiomas añadidos (pt, fr, de): cada uno vive en src/i18n/locales/<lang>.ts como un `LocaleBundle`.
 * Los tipos se derivan del inglés, así que si falta una clave en un idioma `astro check` falla.
 * en/es siguen en sus archivos originales (ui.ts, demos.ts, components.ts, lib/samples.ts).
 */
import type { Lang, UIDict } from './ui';
import type { anatomy, geo, samplesIndex, sampleBar } from './components';
import type { shell, kpi, fc } from './demos';
import type { SampleSlug } from '../lib/samples';
import { pt } from './locales/pt';
import { fr } from './locales/fr';
import { de } from './locales/de';

/** Quita los literales de `as const`: el inglés define la forma, no el texto. */
export type Widen<T> = T extends string
  ? string
  : T extends (...a: infer A) => infer R
    ? (...a: A) => Widen<R>
    : T extends readonly (infer U)[]
      ? readonly Widen<U>[]
      : T extends object
        ? { readonly [K in keyof T]: Widen<T[K]> }
        : T;

export type ExtraLang = 'pt' | 'fr' | 'de';

export interface LocaleBundle {
  ui: UIDict;
  /** Demos (/demos/*). */
  shell: Widen<(typeof shell)['en']>;
  kpi: Widen<(typeof kpi)['en']>;
  fc: Widen<(typeof fc)['en']>;
  /** Componentes con texto propio (components.ts). */
  anatomy: Widen<(typeof anatomy)['en']>;
  geo: Widen<(typeof geo)['en']>;
  samplesIndex: Widen<(typeof samplesIndex)['en']>;
  sampleBar: Widen<(typeof sampleBar)['en']>;
  /** Etiquetas de precios (lib/pricing.ts). */
  pricing: { per: { month: string; appointment: string }; or: string; quote: string; quoteFrom: string };
  /** Fichas del índice de sitios de muestra (lib/samples.ts). Los sitios en sí se quedan en español. */
  samples: Record<SampleSlug, { sector: string; blurb: string; tags: readonly string[] }>;
}

export const locales: Record<ExtraLang, LocaleBundle> = { pt, fr, de };

export const isExtra = (lang: Lang): lang is ExtraLang => lang === 'pt' || lang === 'fr' || lang === 'de';

type Section = Exclude<keyof LocaleBundle, 'ui' | 'pricing' | 'samples'>;
/** Texto de una sección: en/es del objeto base; pt/fr/de del bundle del idioma. */
export function section<S extends Section>(name: S, base: { en: unknown; es: unknown }, lang: Lang): LocaleBundle[S] {
  return (isExtra(lang) ? locales[lang][name] : base[lang]) as LocaleBundle[S];
}

/** Etiqueta BCP 47 para <html lang> y hreflang. */
export const htmlLang: Record<Lang, string> = { en: 'en', es: 'es', pt: 'pt-BR', fr: 'fr-FR', de: 'de-DE' };
/** Locale de Intl (números, porcentajes y fechas). */
export const intlLocale = (lang: Lang): string => ({ en: 'en-US', es: 'es-MX', pt: 'pt-BR', fr: 'fr-FR', de: 'de-DE' })[lang];
/** og:locale. */
export const ogLocale: Record<Lang, string> = { en: 'en_US', es: 'es_MX', pt: 'pt_BR', fr: 'fr_FR', de: 'de_DE' };
/** data-language de Turnstile. */
export const turnstileLang: Record<Lang, string> = { en: 'en', es: 'es', pt: 'pt-br', fr: 'fr', de: 'de' };
