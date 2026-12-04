import { describe, expect, it } from 'vitest';
import { ADDRESS, PHONE_TEXT, WHATSAPP, contractorJsonLd, faq, faqJsonLd, llmsTxt, projectBySlug, projectJsonLd, projects, quality, services, yearsOf } from './grupo-basalto';
import { projectSvg, heroSvg } from './grupo-basalto-art';
import { estimate, matchesProject, money, validM2 } from './grupo-basalto-logic';

describe('filtros del portafolio', () => {
  const keys = projects.map((p) => ({ type: p.type, status: p.status, year: String(p.year) }));
  const n = (f: Partial<{ type: string; status: string; year: string }>) => keys.filter((k) => matchesProject(k, { type: '', status: '', year: '', ...f })).length;
  it('sin filtros muestra todo', () => expect(n({})).toBe(projects.length));
  it('filtra por tipo, estado y año, y los combina', () => {
    expect(n({ type: 'residencial' })).toBe(4);
    expect(n({ type: 'industrial' })).toBe(3);
    expect(n({ status: 'en-obra' })).toBe(3);
    expect(n({ year: '2025' })).toBe(3);
    expect(n({ type: 'industrial', status: 'en-obra' })).toBe(1);
    expect(n({ type: 'comercial', year: '2020' })).toBe(0);
  });
  it('los años del selector existen en los datos', () => expect(yearsOf().every((y) => n({ year: String(y) }) > 0)).toBe(true));
});

describe('cotización simulada', () => {
  it('valida los m²', () => {
    expect(validM2('120')).toBe(120);
    expect(validM2('19')).toBeNull();
    expect(validM2('100001')).toBeNull();
    expect(validM2('12.5')).toBeNull();
    expect(validM2('abc')).toBeNull();
  });
  it('calcula un rango ordenado y sube con el plazo corto', () => {
    const a = estimate('industrial', 1000, 'holgado');
    expect(a).toEqual({ low: 8820000, high: 10780000 });
    expect(estimate('industrial', 1000, 'urgente').low).toBeGreaterThan(a.low);
    expect(estimate('comercial', 500, 'normal').high).toBeGreaterThan(estimate('comercial', 500, 'normal').low);
  });
  it('formatea con código de moneda', () => expect(money(14500)).toBe('$14,500 MXN'));
});

describe('contenido ficticio y seguro', () => {
  const all = JSON.stringify([projects, services, quality, faq]);
  it('teléfono y WhatsApp de ejemplo', () => {
    expect(PHONE_TEXT).toBe('00 0000 0000');
    expect(WHATSAPP).toBe('5210000000000');
    expect(ADDRESS.zip).toBe('00000');
  });
  it('no nombra certificadoras ni normas reales', () => {
    expect(all).not.toMatch(/\bISO\b|OHSAS|LEED|NOM-|IMSS|CMIC|ONNCCE/i);
    expect(quality.every((q) => q.tag === 'Certificación de ejemplo')).toBe(true);
  });
  it('slugs únicos y datos completos', () => {
    expect(new Set(projects.map((p) => p.slug)).size).toBe(projects.length);
    expect(projectBySlug('torre-sauce').name).toBe('Torre Sauce');
  });
  it('JSON-LD parseable: GeneralContractor, FAQPage y BreadcrumbList', () => {
    const g = JSON.parse(JSON.stringify(contractorJsonLd('https://x.test')));
    expect(g['@graph'][0]['@type']).toBe('GeneralContractor');
    expect(JSON.parse(JSON.stringify(faqJsonLd())).mainEntity).toHaveLength(faq.length);
    expect(projectJsonLd(projects[0]!, 'https://x.test').itemListElement).toHaveLength(3);
  });
  it('llms.txt marca EJEMPLO', () => expect(llmsTxt('https://x.test')).toContain('EJEMPLO'));
  it('SVG sin style en línea (CSP) y con ids únicos por proyecto', () => {
    const svgs = [heroSvg(), ...projects.map(projectSvg)];
    expect(svgs.every((s) => !/\sstyle=/.test(s))).toBe(true);
    const ids = svgs.flatMap((s) => [...s.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
    expect(new Set(ids).size).toBe(ids.length);
  });
});
