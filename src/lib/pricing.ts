/**
 * Precios: formato y generación de pricing.json a partir de la colección `services`.
 * Funciones puras (sin astro:content) para poder probarlas con Vitest.
 */
import type { Lang } from '../i18n/ui';
import type { Money, ServiceData } from './services-schema';

export type Currency = 'mxn' | 'usd';

const group = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

const PER: Record<Lang, Record<'month' | 'appointment', string>> = {
  en: { month: '/mo', appointment: ' per attended appointment' },
  es: { month: '/mes', appointment: ' por cita que asiste' },
};
const OR: Record<Lang, string> = { en: 'or', es: 'o' };

const QUOTE: Record<Lang, string> = { en: 'Quote', es: 'Cotización' };

const QUOTE_FROM: Record<Lang, string> = { en: 'Quote · from', es: 'Cotización · desde' };

/** Cotización con piso publicado: `quote: true` y `amount` > 0. */
export const isQuoteFrom = (m: Money) => !!m.quote && m.amount > 0;

/** «$6,900 MXN», «$3,500 MXN/mes», «$34,900 MXN + $2,900 MXN/mes», «USD 850», «Cotización», «Cotización · desde $3,900 MXN». Siempre con código de moneda; sin IVA. */
export function formatMoney(m: Money, cur: Currency, lang: Lang): string {
  const fmt = (n: number) => (cur === 'mxn' ? `$${group(n)} MXN` : `USD ${group(n)}`);
  if (m.quote) return m.amount > 0 ? `${QUOTE_FROM[lang]} ${fmt(m.amount)}` : QUOTE[lang];
  let s = fmt(m.amount);
  if (m.per) s += PER[lang][m.per];
  if (m.monthly) s += ` ${m.monthlyJoin === 'or' ? OR[lang] : '+'} ${fmt(m.monthly)}${PER[lang].month}`;
  if (m.extra) s += ` ${m.extra[lang]}`;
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
