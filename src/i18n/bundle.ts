/**
 * Idiomas añadidos (pt, fr, de; desde 2026-12-27, zh, ja, ar, hi, id, ru): cada uno vive en src/i18n/locales/<lang>.ts como un `LocaleBundle`.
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
import { zh } from './locales/zh';
import { ja } from './locales/ja';
import { ar } from './locales/ar';
import { hi } from './locales/hi';
import { id } from './locales/id';
import { ru } from './locales/ru';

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

export type ExtraLang = Exclude<Lang, 'en' | 'es'>;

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

export const locales: Record<ExtraLang, LocaleBundle> = { pt, fr, de, zh, ja, ar, hi, id, ru };

export const isExtra = (lang: Lang): lang is ExtraLang => lang !== 'en' && lang !== 'es';

type Section = Exclude<keyof LocaleBundle, 'ui' | 'pricing' | 'samples'>;
/** Texto de una sección: en/es del objeto base; los demás, del bundle del idioma. */
export function section<S extends Section>(name: S, base: { en: unknown; es: unknown }, lang: Lang): LocaleBundle[S] {
  return (isExtra(lang) ? locales[lang][name] : base[lang]) as LocaleBundle[S];
}

/** Etiqueta BCP 47 para <html lang> y hreflang. */
export const htmlLang: Record<Lang, string> = { en: 'en', es: 'es', pt: 'pt-BR', fr: 'fr-FR', de: 'de-DE', zh: 'zh-CN', ja: 'ja-JP', ar: 'ar', hi: 'hi-IN', id: 'id-ID', ru: 'ru-RU' };
/** Locale de Intl (números, porcentajes y fechas). El árabe usa cifras 0-9, como en los textos. */
export const intlLocale = (lang: Lang): string =>
  ({ en: 'en-US', es: 'es-MX', pt: 'pt-BR', fr: 'fr-FR', de: 'de-DE', zh: 'zh-CN', ja: 'ja-JP', ar: 'ar-u-nu-latn', hi: 'hi-IN', id: 'id-ID', ru: 'ru-RU' })[lang];
/** og:locale. */
export const ogLocale: Record<Lang, string> = { en: 'en_US', es: 'es_MX', pt: 'pt_BR', fr: 'fr_FR', de: 'de_DE', zh: 'zh_CN', ja: 'ja_JP', ar: 'ar_AR', hi: 'hi_IN', id: 'id_ID', ru: 'ru_RU' };
/** data-language de Turnstile. */
export const turnstileLang: Record<Lang, string> = { en: 'en', es: 'es', pt: 'pt-br', fr: 'fr', de: 'de', zh: 'zh-cn', ja: 'ja', ar: 'ar', hi: 'hi', id: 'id', ru: 'ru' };

/** Dirección de lectura para <html dir>. */
export const dir = (lang: Lang): 'ltr' | 'rtl' => (lang === 'ar' ? 'rtl' : 'ltr');

const COMMA: ReadonlySet<Lang> = new Set(['pt', 'fr', 'de', 'id', 'ru']);
/** Cifra copiada de un README («0.587») con el separador decimal del idioma. */
export const decimal = (value: string, lang: Lang): string => (COMMA.has(lang) ? value.replace('.', ',') : value);

/** CV en PDF: solo existe en estos idiomas; en los demás se ofrece el de inglés (el texto del enlace lo dice). */
const CV: ReadonlySet<Lang> = new Set(['en', 'es', 'pt', 'fr', 'de']);
export const cv = (lang: Lang): { href: string; hreflang: string } => {
  const l = CV.has(lang) ? lang : 'en';
  return { href: `/cv/Jalil_Munoz_Robles_CV_${l.toUpperCase()}.pdf`, hreflang: htmlLang[l] };
};
