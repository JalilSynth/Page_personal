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

/** «$6,900», «$3,500/mes», «$34,900 + $2,900/mes», «$14,900 + 15 %». Sin «desde» ni IVA. */
export function formatMoney(m: Money, cur: Currency, lang: Lang): string {
  const sym = cur === 'mxn' ? '$' : 'USD ';
  let s = `${sym}${group(m.amount)}`;
  if (m.per) s += PER[lang][m.per];
  if (m.monthly) s += ` ${m.monthlyJoin === 'or' ? OR[lang] : '+'} ${sym}${group(m.monthly)}${PER[lang].month}`;
  if (m.extra) s += ` ${m.extra[lang]}`;
  return s;
}

/** Paquete de menor cobro inicial en esa moneda, sin contar los que ofrecen la mensualidad como alternativa (Extras). */
export function cheapest(s: Pick<ServiceData, 'packages'>, cur: Currency) {
  const base = s.packages.filter((p) => !(p[cur].monthly && p[cur].monthlyJoin === 'or'));
  const pool = base.length > 0 ? base : s.packages;
  return pool.reduce((a, b) => (b[cur].amount < a[cur].amount ? b : a));
}

export interface PricingJson {
  version: 1;
  currencies: { mxn: { code: 'MXN'; vat: 'excluded' }; usd: { code: 'USD' } };
  services: Array<{
    slug: string;
    division: string;
    title: { en: string; es: string };
    packages: Array<{ id: string; name: { en: string; es: string }; mxn: Money; usd: Money }>;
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
      packages: e.data.packages.map((p) => ({ id: p.id, name: p.name, mxn: p.mxn, usd: p.usd })),
    })),
  };
}
