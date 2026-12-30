import { describe, expect, it } from 'vitest';
import { graph, PERSON_ID, WEBSITE_ID, SITE_LANGUAGES, sameAs, type PageInfo } from './jsonld';
import { links } from './site';
import vocab from './fixtures/schemaorg-subset.json';
import { llmsTxt, llmsFullTxt } from './llms';

const page = (kind: PageInfo['kind'], url = 'https://mrjalil.com/'): PageInfo => ({
  kind,
  url,
  inLanguage: 'es',
  name: 'Jalil Muñoz Robles (mrjalil) · Físico',
  description: 'Físico, científico de datos e ingeniero de ML/IA en Ciudad de México.',
  jobTitle: 'Físico, científico de datos e ingeniero de ML/IA',
  personDescription: 'Físico en Ciudad de México.',
  image: 'https://mrjalil.com/og/v4/es.jpg',
});

type Node = Record<string, unknown> & { '@type'?: string; '@id'?: string };
const classes = vocab.classes as Record<string, string[]>;

/** Recorre el grafo: cada @type existe en schema.org y cada propiedad es válida para su tipo. */
function check(node: unknown, path: string, errors: string[]) {
  if (Array.isArray(node)) return node.forEach((n, i) => check(n, `${path}[${i}]`, errors));
  if (!node || typeof node !== 'object') return;
  const n = node as Node;
  const type = n['@type'];
  if (type) {
    const valid = classes[type];
    if (!valid) errors.push(`${path}: tipo sin verificar ${type}`);
    else for (const k of Object.keys(n)) if (!k.startsWith('@') && !valid.includes(k)) errors.push(`${path}: ${type} no tiene ${k}`);
  }
  for (const [k, v] of Object.entries(n)) if (!k.startsWith('@')) check(v, `${path}.${k}`, errors);
}

describe('JSON-LD del sitio', () => {
  it('el verificador sí detecta tipos y propiedades inválidos', () => {
    const errors: string[] = [];
    check({ '@type': 'Person', name: 'x', jobTitel: 'y', address: { '@type': 'Adress' } }, 'p', errors);
    expect(errors).toEqual(['p: Person no tiene jobTitel', 'p.address: tipo sin verificar Adress']);
  });

  it('cada tipo y propiedad existe en schema.org (vocabulario oficial)', () => {
    for (const kind of ['home', 'about', 'page'] as const) {
      const errors: string[] = [];
      check(graph(page(kind))['@graph'], kind, errors);
      expect(errors).toEqual([]);
    }
  });

  it('Person, WebSite y WebPage con @id estables y referencias que resuelven', () => {
    const g = graph(page('page', 'https://mrjalil.com/es/services'))['@graph'] as Node[];
    expect(g.map((n) => n['@type'])).toEqual(['Person', 'WebSite', 'WebPage']);
    const [p, w, wp] = g as [Node, Node, Node];
    expect(p['@id']).toBe('https://mrjalil.com/#person');
    expect(w['@id']).toBe('https://mrjalil.com/#website');
    expect(wp['@id']).toBe('https://mrjalil.com/es/services#webpage');
    const ids = new Set(g.map((n) => n['@id']));
    const refs = JSON.stringify(g).match(/"@id":"[^"]+"/g)!.map((r) => r.slice(7, -1));
    for (const r of refs) expect(ids.has(r)).toBe(true);
    expect(w.publisher).toEqual({ '@id': PERSON_ID });
    expect(wp.isPartOf).toEqual({ '@id': WEBSITE_ID });
    expect(wp.about).toBeUndefined();
  });

  it('la persona: nombres, rol en el idioma, Ciudad de México, UAEMex, temas, idiomas y perfiles', () => {
    const p = graph(page('home'))['@graph'][0] as Node;
    expect(p.name).toBe('Jalil Muñoz Robles');
    expect(p.alternateName).toEqual(['Jalil', 'mrjalil', 'Jalil Muñoz', 'Mr Jalil']);
    expect(p.jobTitle).toBe('Físico, científico de datos e ingeniero de ML/IA');
    expect(p.address).toMatchObject({ addressLocality: 'Ciudad de México', addressCountry: 'MX' });
    expect(p.alumniOf).toMatchObject({ name: 'Universidad Autónoma del Estado de México', alternateName: 'UAEMex' });
    expect(p.hasCredential).toBeUndefined(); // título de Física pendiente (2026-12-24)
    expect(p.knowsAbout).toEqual(['Quantum Machine Learning', 'Post-Quantum Cryptography', 'Quantum Computing', 'Machine Learning', 'AI Engineering', 'LLMs', 'Forecasting', 'Data Engineering', 'Physics']);
    expect(p.knowsLanguage).toEqual(['es', 'en', 'de']);
    expect(p.sameAs).toEqual(sameAs());
    expect(p.sameAs).toContain(links.github);
    for (const red of [links.youtube, links.instagram, links.tiktok]) expect(p.sameAs).toContain(red);
    for (const u of p.sameAs as string[]) expect(u).toMatch(/^https:\/\//);
  });

  it('inicio y Sobre mí apuntan a la persona; Sobre mí es ProfilePage', () => {
    const home = graph(page('home'))['@graph'][2] as Node;
    expect(home['@type']).toBe('WebPage');
    expect(home.about).toEqual({ '@id': PERSON_ID });
    expect(home.mainEntity).toEqual({ '@id': PERSON_ID });
    const about = graph(page('about', 'https://mrjalil.com/es/about'))['@graph'][2] as Node;
    expect(about['@type']).toBe('ProfilePage');
    expect(about.mainEntity).toEqual({ '@id': PERSON_ID });
  });

  it('el sitio declara los 5 idiomas', () => {
    const w = graph(page('page'))['@graph'][1] as Node;
    expect(w.inLanguage).toEqual([...SITE_LANGUAGES]);
    expect(w.name).toBe('mrjalil');
    expect(w.alternateName).toBe('Jalil Muñoz Robles');
  });
});

describe('llms.txt', () => {
  it('título, resumen y enlaces a Sobre mí, Proyectos, Servicios y Contacto en en y es', () => {
    const s = llmsTxt();
    expect(s.startsWith('# Jalil Muñoz Robles (mrjalil)\n\n> ')).toBe(true);
    for (const u of ['/about', '/quantum-ai', '/projects', '/services', '/contact', '/es/about', '/es/projects', '/es/services', '/es/contact'])
      expect(s).toContain(`(https://mrjalil.com${u})`);
    expect(s).toContain('https://mrjalil.com/llms-full.txt');
    expect(s).toContain('Mexico City');
  });

  it('llms-full.txt lista proyectos y servicios en los dos idiomas', () => {
    const s = llmsFullTxt(
      [{ title: 'GridForecast', tagline: { en: 'Load forecasting.', es: 'Pronóstico de carga.' }, stack: ['Python'], links: [] }],
      [{ slug: 'forecasting', title: { en: 'Forecasting', es: 'Pronóstico' }, tagline: { en: 'Forecasts.', es: 'Pronósticos.' } }],
    );
    expect(s).toContain('- GridForecast: Load forecasting. Stack: Python.');
    expect(s).toContain('- GridForecast: Pronóstico de carga. Stack: Python.');
    expect(s).toContain('[Pronóstico](https://mrjalil.com/es/services/forecasting)');
    expect(s).toContain('UAEMex');
  });

  it('llms-full.txt usa el título traducido cuando el proyecto lo tiene', () => {
    const s = llmsFullTxt(
      [{ title: { en: 'Atmospheric water harvesting with PINNs', es: 'Captación de agua atmosférica con PINN' }, tagline: { en: 'PINNs.', es: 'PINN.' }, stack: ['Python'], links: [] }],
      [],
    );
    expect(s).toContain('- Atmospheric water harvesting with PINNs: PINNs. Stack: Python.');
    expect(s).toContain('- Captación de agua atmosférica con PINN: PINN. Stack: Python.');
  });
});
