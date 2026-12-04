import { describe, expect, it } from 'vitest';
import { FUENTES_RESICO, RESICO_2022, RESICO_2027, isrResico, ivaEjemplo, money, parseMonto, pct, tablaResico } from './rivera-ochoa-logic';
import { ADDRESS, PHONE_TEXT, WHATSAPP, areas, articleBySlug, articles, blogJsonLd, faq, faqJsonLd, firmJsonLd, llmsTxt, team } from './rivera-ochoa';
import { areaIcon, brandSvg, heroSvg, monogramSvg } from './rivera-ochoa-art';

describe('ISR RESICO (tasas reales del art. 113-E LISR, cálculo de ejemplo)', () => {
  it('aplica la tasa del renglón a todo el ingreso en valores conocidos', () => {
    expect(isrResico(20000, RESICO_2022)).toEqual({ rate: 0.01, impuesto: 200, neto: 19800 });
    expect(isrResico(25000, RESICO_2022)?.impuesto).toBe(250);
    expect(isrResico(25000.01, RESICO_2022)?.rate).toBe(0.011);
    expect(isrResico(45000, RESICO_2022)?.impuesto).toBe(495);
    expect(isrResico(60000, RESICO_2022)?.impuesto).toBe(900);
    expect(isrResico(100000, RESICO_2022)?.impuesto).toBe(2000);
    expect(isrResico(208333.33, RESICO_2022)?.rate).toBe(0.02);
    expect(isrResico(208333.34, RESICO_2022)?.rate).toBe(0.025);
    expect(isrResico(250000, RESICO_2022)?.impuesto).toBe(6250);
  });
  it('tasas reales: 1 %, 1.1 %, 1.5 %, 2 % y 2.5 %, iguales antes y después de la reforma', () => {
    const tasas = (t: typeof RESICO_2022) => t.tramos.map((x) => x.rate);
    expect(tasas(RESICO_2022)).toEqual([0.01, 0.011, 0.015, 0.02, 0.025]);
    expect(tasas(RESICO_2027)).toEqual(tasas(RESICO_2022));
    expect(RESICO_2022.tramos.map((x) => x.max)).toEqual([25000, 50000, 83333.33, 208333.33, 3_500_000]);
  });
  it('tope: $3.5 M hasta el 31-dic-2026 y $5 M desde el 1-ene-2027 (DOF 13-11-2026)', () => {
    expect(tablaResico('2026-12-31')).toBe(RESICO_2022);
    expect(tablaResico('2027-01-01')).toBe(RESICO_2027);
    expect(tablaResico('2024-06-15')).toBe(RESICO_2022);
    expect(isrResico(3_500_000, RESICO_2022)).not.toBeNull();
    expect(isrResico(3_500_000.01, RESICO_2022)).toBeNull();
    expect(isrResico(4_000_000, RESICO_2027)?.rate).toBe(0.025);
    expect(isrResico(5_000_000.01, RESICO_2027)).toBeNull();
    expect(isrResico(-1, RESICO_2022)).toBeNull();
    expect(isrResico(0, RESICO_2022)).toEqual({ rate: 0.01, impuesto: 0, neto: 0 });
  });
  it('fuentes: SAT y texto vigente de la ley', () => {
    expect(FUENTES_RESICO.sat).toMatch(/^https:\/\/[^/]*sat\.gob\.mx\//);
    expect(FUENTES_RESICO.ley).toMatch(/diputados\.gob\.mx.*LISR\.pdf$/);
  });
});

describe('IVA ilustrativo', () => {
  it('trasladado mayor que acreditable: saldo a pagar', () => {
    expect(ivaEjemplo(100000, 40000, 0.16)).toEqual({ trasladado: 16000, acreditable: 6400, saldo: 9600, estado: 'a-pagar' });
  });
  it('acreditable mayor: saldo a favor', () => {
    expect(ivaEjemplo(10000, 50000, 0.16)).toEqual({ trasladado: 1600, acreditable: 8000, saldo: 6400, estado: 'a-favor' });
  });
  it('iguales, o tasa 0: cero', () => {
    expect(ivaEjemplo(1000, 1000, 0.16).estado).toBe('cero');
    expect(ivaEjemplo(5000, 100, 0)).toMatchObject({ trasladado: 0, saldo: 0, estado: 'cero' });
  });
  it('redondea a centavos', () => {
    expect(ivaEjemplo(33.33, 0, 0.16).trasladado).toBe(5.33);
  });
});

describe('captura de montos', () => {
  it('acepta formatos comunes', () => {
    expect(parseMonto('20000')).toBe(20000);
    expect(parseMonto('20,000')).toBe(20000);
    expect(parseMonto('$1,234,567.89')).toBe(1234567.89);
    expect(parseMonto(' 0 ')).toBe(0);
  });
  it('rechaza lo demás', () => {
    for (const bad of ['', 'abc', '-5', '1,23', '12.345', '1e5', '100000001', '1.2.3']) expect(parseMonto(bad)).toBeNull();
  });
  it('da formato de moneda con código', () => {
    expect(money(1234.5)).toBe('$1,234.50 MXN');
    expect(pct(0.011)).toBe('1.1 %');
  });
});

describe('contenido', () => {
  it('3 artículos con slug único y fecha válida', () => {
    expect(articles).toHaveLength(3);
    expect(new Set(articles.map((a) => a.slug)).size).toBe(3);
    for (const a of articles) { expect(Number.isNaN(Date.parse(a.date))).toBe(false); expect(a.body.length).toBeGreaterThanOrEqual(3); }
    expect(articleBySlug(articles[0]!.slug)).toBe(articles[0]);
  });
  it('los artículos no citan artículos de ley ni siglas de leyes', () => {
    const text = articles.map((a) => a.body.join(' ')).join(' ');
    expect(text).not.toMatch(/art[ií]culo\s+\d|\bLISR\b|\bLFT\b|\bCFF\b|\bDOF\b/i);
  });
  it('equipo ficticio con cédula de ejemplo y sin colegios', () => {
    expect(team.length).toBeGreaterThanOrEqual(4);
    for (const t of team) expect(t.cedula).toMatch(/Ejemplo/);
    expect(JSON.stringify(team)).not.toMatch(/colegio|barra mexicana|IMCP/i);
  });
  it('teléfono, WhatsApp y C.P. inválidos a propósito', () => {
    expect(PHONE_TEXT).toBe('00 0000 0000');
    expect(WHATSAPP).toBe('5210000000000');
    expect(ADDRESS.zip).toBe('00000');
  });
  it('al menos 6 áreas y 6 preguntas', () => { expect(areas.length).toBeGreaterThanOrEqual(6); expect(faq.length).toBeGreaterThanOrEqual(6); });
});

describe('JSON-LD y llms.txt', () => {
  const site = 'https://ejemplo.test';
  it('AccountingService y LegalService en el grafo, serializable', () => {
    const g = firmJsonLd(site)['@graph'];
    expect(g.map((n) => n['@type'])).toEqual(['AccountingService', 'LegalService']);
    expect(() => JSON.parse(JSON.stringify(firmJsonLd(site)))).not.toThrow();
  });
  it('FAQPage con todas las preguntas', () => expect(faqJsonLd().mainEntity).toHaveLength(faq.length));
  it('BlogPosting con autor, fecha y editorial', () => {
    const j = blogJsonLd(articles[0]!, site);
    expect(j['@type']).toBe('BlogPosting');
    expect(j.datePublished).toBe(articles[0]!.date);
    expect(j.author['@type']).toBe('Person');
  });
  it('llms.txt dice EJEMPLO y que no es asesoría', () => {
    expect(llmsTxt(site)).toContain('EJEMPLO');
    expect(llmsTxt(site)).toContain('NO es asesoría fiscal');
  });
});

describe('ilustraciones', () => {
  it('SVG sin style y sin ids repetidos', () => {
    const all = [heroSvg(), brandSvg(), ...team.map((t) => monogramSvg(t)), ...areas.map((a) => areaIcon(a.icon))];
    for (const s of all) { expect(s.startsWith('<svg')).toBe(true); expect(s).not.toMatch(/style=/); }
    const ids = [...all.join('').matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
