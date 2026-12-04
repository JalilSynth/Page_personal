import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { describe, expect, it } from 'vitest';
import { buildPricing, cheapest, cheapestAddon, formatMoney } from './pricing';
import { serviceSchema, type ServiceData } from './services-schema';

const dir = join(process.cwd(), 'src/content/services');
const entries = readdirSync(dir)
  .filter((f) => f.endsWith('.yaml'))
  .map((f) => ({ id: f.replace(/\.yaml$/, ''), data: serviceSchema.parse(parse(readFileSync(join(dir, f), 'utf8'))) as ServiceData }));
const map = new Map(entries.map((e) => [e.id, e.data]));
const svc = (id: string): ServiceData => {
  const d = map.get(id);
  if (!d) throw new Error('falta el servicio ' + id);
  return d;
};
const published = entries.filter((e) => !e.data.draft);

describe('catálogo', () => {
  it('tiene las 17 fichas del plan en su división', () => {
    const plan: Record<string, string[]> = {
      'data-ai': ['forecasting', 'dashboards-kpi', 'ml-custom', 'data-engineering', 'marketing-measurement', 'chatbots'],
      web: ['websites', 'seo', 'digital-products', 'ai-visibility'],
      content: ['video-editing', 'design', 'creative', 'clipping'],
      growth: ['ads', 'setter', 'shadow-operator'],
    };
    for (const [division, slugs] of Object.entries(plan)) {
      for (const slug of slugs) expect(map.get(slug)?.division, slug).toBe(division);
    }
    expect(entries).toHaveLength(17);
  });

  it('solo Contenido y Crecimiento están en borrador', () => {
    for (const e of entries) {
      expect(e.data.draft, e.id).toBe(e.data.division === 'content' || e.data.division === 'growth');
    }
    expect(published).toHaveLength(10);
  });

  it('cada paquete publicado tiene precio en MXN y en USD', () => {
    for (const e of published) {
      for (const p of e.data.packages) {
        expect(Number.isFinite(p.mxn.amount), `${e.id}/${p.id} mxn`).toBe(true);
        expect(Number.isFinite(p.usd.amount), `${e.id}/${p.id} usd`).toBe(true);
        expect(p.deliverables.en.length, `${e.id}/${p.id}`).toBe(p.deliverables.es.length);
      }
    }
  });

  it('los precios son exactamente los del plan (§7)', () => {
    // 'servicio/paquete': [MXN, USD, mensualidad MXN, mensualidad USD]
    const expected: Record<string, [number, number, number?, number?]> = {
      'dashboards-kpi/diagnostic': [4900, 290],
      'dashboards-kpi/dashboard': [6900, 400],
      'dashboards-kpi/connected': [14900, 850],
      'dashboards-kpi/monitoring': [3500, 210],
      'forecasting/basic': [8900, 500],
      'forecasting/standard': [19900, 1150],
      'forecasting/operational': [34900, 1950, 2900, 170],
      'ml-custom/poc': [14900, 850],
      'ml-custom/production': [34900, 1950],
      'ml-custom/retainer': [9900, 560],
      'data-engineering/automation': [7900, 450],
      'data-engineering/data-stack': [24900, 1400],
      'data-engineering/snowflake': [39900, 2200],
      'marketing-measurement/attribution-mmm': [19900, 1150],
      'chatbots/basic': [7900, 450, 990, 60],
      'chatbots/standard': [16900, 950, 1900, 120],
      'chatbots/premium': [34900, 1900, 3900, 230],
      'websites/landing': [6900, 450],
      'websites/business': [14900, 950],
      'websites/store': [24900, 1600],
      'websites/extras': [3500, 220, 790, 50],
      'seo/audit': [4900, 300],
      'seo/local': [7900, 480],
      'seo/growth': [14900, 900],
      'digital-products/lead-magnet': [3900, 250],
      'digital-products/infoproduct': [14900, 900],
      'digital-products/launch': [14900, 900],
      'ai-visibility/audit': [3900, 250],
      'video-editing/basic': [3900, 250],
      'video-editing/standard': [8900, 550],
      'video-editing/premium': [16900, 1100],
      'design/basic': [4500, 300],
      'design/standard': [12500, 750],
      'design/premium': [24900, 1500],
      'creative/basic': [4900, 300],
      'creative/standard': [11900, 700],
      'creative/premium': [22900, 1400],
      'clipping/basic': [3500, 220],
      'clipping/standard': [7900, 480],
      'clipping/premium': [14900, 900],
      'ads/basic': [6500, 450],
      'ads/standard': [11900, 800],
      'ads/premium': [19900, 1400],
      'setter/per-appointment': [450, 30],
      'setter/hybrid': [5900, 350],
      'setter/system': [9900, 600],
      'shadow-operator/diagnostic': [4900, 290],
      'shadow-operator/launch': [0, 0],
      'shadow-operator/partner': [9900, 600],
    };
    const actual: string[] = entries.flatMap((e) => e.data.packages.map((p) => `${e.id}/${p.id}`));
    expect(actual.sort()).toEqual(Object.keys(expected).sort());
    for (const [key, [mxn, usd, mMxn, mUsd]] of Object.entries(expected)) {
      const [slug = '', id] = key.split('/');
      const p = svc(slug).packages.find((x) => x.id === id)!;
      expect([p.mxn.amount, p.usd.amount, p.mxn.monthly, p.usd.monthly], key).toEqual([mxn, usd, mMxn, mUsd]);
    }
  });

  it('comisiones y notas del plan están presentes', () => {
    const pkg = (s: string, id: string) => svc(s).packages.find((p) => p.id === id)!;
    expect(pkg('digital-products', 'launch').mxn.extra).toBeUndefined();
    expect(pkg('digital-products', 'launch').usd.extra).toBeUndefined();
    expect(pkg('dashboards-kpi', 'monitoring').addon).toBe(true);
    expect(pkg('ai-visibility', 'audit').mxn.quote).toBe(true);
    expect(pkg('ads', 'premium').mxn.extra?.es).toBe('o 12 % de la pauta');
    expect(pkg('setter', 'hybrid').usd.extra?.en).toBe('+ 5 %');
    expect(pkg('shadow-operator', 'partner').mxn.extra?.es).toBe('+ 20 %');
    expect(svc('chatbots').notes.map((n) => n.es).join(' ')).toMatch(/Meta cobra aparte/);
    expect(svc('ads').notes.map((n) => n.es).join(' ')).toMatch(/pauta va aparte/);
  });

  it('copy sin frases prohibidas ni testimonios', () => {
    const text = JSON.stringify(entries.map((e) => e.data));
    expect(text).not.toMatch(/unlock|elevate|seamless|potencia tu negocio|testimonial|testimonio/i);
  });
});

describe('formatMoney', () => {
  const m = (o: Partial<Parameters<typeof formatMoney>[0]> & { amount: number }) => ({ monthlyJoin: 'plus' as const, ...o });
  it('siempre lleva el código de moneda junto a la cifra', () => {
    expect(formatMoney(m({ amount: 6900 }), 'mxn', 'es')).toBe('$6,900 MXN');
    expect(formatMoney(m({ amount: 850 }), 'usd', 'en')).toBe('USD 850');
    expect(formatMoney(m({ amount: 3500, per: 'month' }), 'mxn', 'es')).toBe('$3,500 MXN/mes');
    expect(formatMoney(m({ amount: 990, per: 'month' }), 'mxn', 'es')).toBe('$990 MXN/mes');
    expect(formatMoney(m({ amount: 34900, monthly: 2900 }), 'mxn', 'es')).toBe('$34,900 MXN + $2,900 MXN/mes');
    expect(formatMoney(m({ amount: 1950, monthly: 170 }), 'usd', 'en')).toBe('USD 1,950 + USD 170/mo');
  });
  it('formatea alternativas, comisiones y cotización', () => {
    expect(formatMoney(m({ amount: 3500, monthly: 790, monthlyJoin: 'or' }), 'mxn', 'es')).toBe('$3,500 MXN o $790 MXN/mes');
    expect(formatMoney(m({ amount: 450, per: 'appointment' }), 'mxn', 'es')).toBe('$450 MXN por cita que asiste');
    expect(formatMoney(m({ amount: 0, quote: true }), 'mxn', 'es')).toBe('Cotización');
    expect(formatMoney(m({ amount: 0, quote: true }), 'usd', 'en')).toBe('Quote');
  });
  it('ningún precio de la colección sale sin código de moneda', () => {
    for (const e of entries) {
      for (const p of e.data.packages) {
        expect(formatMoney(p.mxn, 'mxn', 'es'), `${e.id}/${p.id}`).toMatch(/MXN|Cotización/);
        expect(formatMoney(p.usd, 'usd', 'en'), `${e.id}/${p.id}`).toMatch(/USD|Quote/);
        expect(formatMoney(p.mxn, 'mxn', 'es')).not.toMatch(/MX\$/);
      }
    }
  });
  it('«desde» no toma Extras, complementos (addon) ni cotizaciones', () => {
    expect(cheapest(svc('websites'), 'mxn')?.id).toBe('landing');
    expect(cheapest(svc('dashboards-kpi'), 'mxn')?.id).toBe('diagnostic');
    expect(cheapest(svc('dashboards-kpi'), 'usd')?.id).toBe('diagnostic');
    expect(cheapestAddon(svc('dashboards-kpi'), 'mxn')?.id).toBe('monitoring');
    expect(cheapest({ packages: [{ addon: false, mxn: { amount: 0, quote: true, monthlyJoin: 'plus' }, usd: { amount: 0, quote: true, monthlyJoin: 'plus' } }] }, 'mxn')).toBeUndefined();
  });
  it('auditoría IA: «Cotización · desde $3,900 MXN» y USD 250 (mismo criterio que otros paquetes de $3,900 MXN)', () => {
    const a = cheapest(svc('ai-visibility'), 'mxn')!;
    expect(formatMoney(a.mxn, 'mxn', 'es')).toBe('Cotización · desde $3,900 MXN');
    expect(formatMoney(cheapest(svc('ai-visibility'), 'usd')!.usd, 'usd', 'en')).toBe('Quote · from USD 250');
  });
  it('lo publicado no incluye comisión sobre ventas (solo bajo cotización a la medida)', () => {
    const published = JSON.stringify(entries.filter((e) => !e.data.draft).map((e) => e.data.packages));
    expect(published).not.toMatch(/%/);
    expect(JSON.stringify(entries.filter((e) => !e.data.draft).map((e) => e.data))).not.toMatch(/% (de ventas|of sales)|comisión sobre|sales commission/i);
  });
  it('los paquetes addon nunca definen el «desde»', () => {
    for (const e of entries) {
      for (const cur of ['mxn', 'usd'] as const) {
        const c = cheapest(e.data, cur);
        if (c) expect(c.addon, `${e.id}/${cur}`).toBe(false);
      }
    }
  });
});

describe('pricing.json', () => {
  const json = buildPricing(entries);

  it('solo incluye servicios publicados', () => {
    expect(json.services.map((s) => s.slug).sort()).toEqual(published.map((e) => e.id).sort());
    expect(JSON.stringify(json)).not.toMatch(/video-editing|shadow-operator/);
    expect(json.services.find((x) => x.slug === 'dashboards-kpi')?.packages.find((p) => p.id === 'monitoring')?.addon).toBe(true);
  });

  it('copia los precios de la colección sin tocarlos', () => {
    for (const s of json.services) {
      const src = svc(s.slug);
      expect(s.packages.map((p) => [p.id, p.mxn, p.usd])).toEqual(src.packages.map((p) => [p.id, p.mxn, p.usd]));
    }
  });

  it('no hay un pricing.json escrito a mano: se genera en el build', () => {
    expect(existsSync(join(process.cwd(), 'public/pricing.json'))).toBe(false);
    const endpoint = readFileSync(join(process.cwd(), 'src/pages/pricing.json.ts'), 'utf8');
    expect(endpoint).toContain("getCollection('services')");
    expect(endpoint).toContain('buildPricing');
    expect(endpoint).not.toMatch(/\b\d{1,3},\d{3}\b|\bamount\s*:/);
  });
});
