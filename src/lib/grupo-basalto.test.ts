import { describe, expect, it } from 'vitest';
import { ADDRESS, PHONE_TEXT, WHATSAPP, contractorJsonLd, faq, faqJsonLd, llmsTxt, projectBySlug, projectJsonLd, projects, quality, services, stats, yearsOf } from './grupo-basalto';
import { projectSvg, heroSvg } from './grupo-basalto-art';
import { countAt, flipDelta, formatCount, orderProjects, parseCount, scrollProgress, segment, stageName, stagesAt } from './grupo-basalto-motion';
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

describe('movimiento: avance de la obra', () => {
  it('el avance va de 0 a 1 con el scroll y se acota', () => {
    expect(scrollProgress(900, 600, 1000)).toBe(0);
    expect(scrollProgress(1200, 600, 1000)).toBe(0);
    expect(scrollProgress(600, 600, 1000)).toBe(0.5);
    expect(scrollProgress(300, 600, 1000)).toBe(1);
    expect(scrollProgress(-400, 600, 1000)).toBe(1);
    expect(scrollProgress(0, 0, 1000)).toBe(1);
  });
  it('segment encadena tramos', () => {
    expect(segment(0.1, 0.2, 0.6)).toBe(0);
    expect(segment(0.4, 0.2, 0.6)).toBeCloseTo(0.5);
    expect(segment(0.9, 0.2, 0.6)).toBe(1);
  });
  it('las etapas son monótonas y terminan en el estado final con la grúa en reposo', () => {
    let prev = stagesAt(0);
    expect(prev.terrain).toBe(0);
    expect(prev.skin).toBe(0);
    for (let i = 1; i <= 100; i++) {
      const s = stagesAt(i / 100);
      for (const k of ['terrain', 'cols', 'slabs', 'skin', 'glass', 'crane'] as const) expect(s[k]).toBeGreaterThanOrEqual(prev[k]);
      prev = s;
    }
    expect(stagesAt(1)).toEqual({ terrain: 1, cols: 1, slabs: 1, skin: 1, glass: 1, crane: 1, swing: 0 });
    expect(stagesAt(7)).toEqual(stagesAt(1));
  });
  it('la grúa se mece poco', () => {
    for (let i = 0; i <= 100; i++) expect(Math.abs(stagesAt(i / 100).swing)).toBeLessThanOrEqual(3.5);
  });
  it('nombra la etapa', () => {
    expect(stageName(0)).toBe('terreno');
    expect(stageName(0.4)).toBe('estructura');
    expect(stageName(1)).toBe('acabados');
  });
});

describe('movimiento: contadores', () => {
  it('cuenta hasta el valor final y no lo rebasa', () => {
    expect(countAt(120000, 0)).toBe(0);
    expect(countAt(120000, 1)).toBe(120000);
    expect(countAt(120000, 5)).toBe(120000);
    const mid = countAt(120000, 0.5);
    expect(mid).toBeGreaterThan(60000);
    expect(mid).toBeLessThan(120000);
  });
  it('lee y da formato a las cifras de la página', () => {
    expect(parseCount('120,000')).toBe(120000);
    expect(parseCount('18')).toBe(18);
    expect(Number.isNaN(parseCount('sin cifra'))).toBe(true);
    expect(formatCount(120000)).toBe('120,000');
    expect(stats.map((s) => parseCount(s.n)).every((n) => n > 0)).toBe(true);
  });
});

describe('movimiento: FLIP y orden del portafolio', () => {
  it('calcula el desplazamiento inverso y omite lo que no se movió', () => {
    expect(flipDelta({ left: 400, top: 100, width: 300, height: 400 }, { left: 0, top: 100, width: 300, height: 400 })).toEqual({ dx: 400, dy: 0 });
    expect(flipDelta({ left: 0, top: 500, width: 300, height: 400 }, { left: 0, top: 100, width: 300, height: 400 })).toEqual({ dx: 0, dy: 400 });
    expect(flipDelta({ left: 10, top: 10.4, width: 1, height: 1 }, { left: 10.3, top: 10, width: 1, height: 1 })).toBeNull();
  });
  const items = projects.map((p, id) => ({ id, year: p.year, m2: p.m2 }));
  it('sin criterio conserva el orden original', () => expect(orderProjects([...items].reverse(), '')).toEqual(items.map((i) => i.id)));
  it('ordena por año y por superficie con empates estables', () => {
    const rec = orderProjects(items, 'recientes').map((i) => projects[i]!);
    expect(rec[0]!.year).toBe(2026);
    expect(rec.every((p, i) => i === 0 || rec[i - 1]!.year >= p.year)).toBe(true);
    const sup = orderProjects(items, 'superficie').map((i) => projects[i]!);
    expect(sup[0]!.slug).toBe('centro-logistico-pedregal');
    expect(sup.every((p, i) => i === 0 || sup[i - 1]!.m2 >= p.m2)).toBe(true);
    expect(orderProjects(items, 'recientes')).toHaveLength(projects.length);
  });
});
