/**
 * Precios: formato y generación de pricing.json a partir de la colección `services`.
 * Funciones puras (sin astro:content) para poder probarlas con Vitest.
 */
import type { Lang } from '../i18n/ui';
import { isExtra, locales, intlLocale } from '../i18n/bundle';
import { isolate } from './text';
import { tx, type Money, type ServiceData } from './services-schema';

export type Currency = 'mxn' | 'usd';


type PricingText = { per: Record<'month' | 'appointment', string>; or: string; quote: string; quoteFrom: string };
const BASE: Record<'en' | 'es', PricingText> = {
  en: { per: { month: '/mo', appointment: ' per attended appointment' }, or: 'or', quote: 'Quote', quoteFrom: 'Quote · from' },
  es: { per: { month: '/mes', appointment: ' por cita que asiste' }, or: 'o', quote: 'Cotización', quoteFrom: 'Cotización · desde' },
};
const P = (lang: Lang): PricingText => (isExtra(lang) ? locales[lang].pricing : BASE[lang]);
/** Agrupación de miles según el idioma (Intl); los montos son idénticos en todos. */
const groupFor = (lang: Lang) => {
  // en/es conservan «6,900» (es-MX de Intl no agrupa números de 4 cifras).
  if (!isExtra(lang)) return (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const nf = new Intl.NumberFormat(intlLocale(lang), { maximumFractionDigits: 0 });
  return (n: number) => nf.format(n);
};

/** Cotización con piso publicado: `quote: true` y `amount` > 0. */
export const isQuoteFrom = (m: Money) => !!m.quote && m.amount > 0;

/** «$6,900 MXN», «$3,500 MXN/mes», «$34,900 MXN + $2,900 MXN/mes», «USD 850», «Cotización», «Cotización · desde $3,900 MXN». Siempre con código de moneda; sin IVA. */
export function formatMoney(m: Money, cur: Currency, lang: Lang): string {
  const group = groupFor(lang);
  const t = P(lang);
  const fmt = (n: number) => isolate(cur === 'mxn' ? `$${group(n)} MXN` : `USD ${group(n)}`, lang);
  if (m.quote) return m.amount > 0 ? `${t.quoteFrom} ${fmt(m.amount)}` : t.quote;
  let s = fmt(m.amount);
  if (m.per) s += t.per[m.per];
  if (m.monthly) s += ` ${m.monthlyJoin === 'or' ? t.or : '+'} ${fmt(m.monthly)}${t.per.month}`;
  if (m.extra) s += ` ${tx(m.extra, lang)}`;
  return s;
}

type PkgLike = { addon?: boolean; mxn: Money; usd: Money };

/**
 * Paquete de menor cobro inicial que define el «desde». Excluye complementos (addon), cotizaciones y los que
 * ofrecen la mensualidad como alternativa (Extras). Si solo hay cotizaciones, toma la de piso más bajo
 * («Cotización · desde $3,900 MXN»). Sin ninguno: undefined (se muestra «Cotización»).
 */
export function cheapest<P extends PkgLike>(s: { packages: P[] }, cur: Currency): P | undefined {
  const min = (pool: P[]) => pool.reduce<P | undefined>((a, b) => (!a || b[cur].amount < a[cur].amount ? b : a), undefined);
  const priced = s.packages.filter((p) => !p.addon && !p[cur].quote && !(p[cur].monthly && p[cur].monthlyJoin === 'or'));
  return min(priced) ?? min(s.packages.filter((p) => !p.addon && isQuoteFrom(p[cur])));
}

/** Complemento (addon) más barato con precio, para mostrarlo aparte. */
export function cheapestAddon<P extends PkgLike>(s: { packages: P[] }, cur: Currency): P | undefined {
  return s.packages
    .filter((p) => p.addon && !p[cur].quote)
    .reduce<P | undefined>((a, b) => (!a || b[cur].amount < a[cur].amount ? b : a), undefined);
}

export interface PricingJson {
  version: 1;
  currencies: { mxn: { code: 'MXN'; vat: 'excluded' }; usd: { code: 'USD' } };
  services: Array<{
    slug: string;
    division: string;
    title: { en: string; es: string };
    packages: Array<{ id: string; name: { en: string; es: string }; addon: boolean; mxn: Money; usd: Money }>;
  }>;
}

type Entry = { id: string; data: ServiceData };

/** Solo servicios publicados, en el orden del catálogo. */
export function buildPricing(entries: Entry[]): PricingJson {
  const order = ['data-ai', 'web', 'content', 'growth'];
  const published = entries
    .filter((e) => !e.data.draft)
    .sort((a, b) => order.indexOf(a.data.division) - order.indexOf(b.data.division) || a.data.order - b.data.order);
  return {
    version: 1,
    currencies: { mxn: { code: 'MXN', vat: 'excluded' }, usd: { code: 'USD' } },
    services: published.map((e) => ({
      slug: e.id,
      division: e.data.division,
      title: e.data.title,
      packages: e.data.packages.map((p) => ({ id: p.id, name: p.name, addon: p.addon, mxn: p.mxn, usd: p.usd })),
    })),
  };
}
