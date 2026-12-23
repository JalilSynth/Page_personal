import { readdirSync, readFileSync } from 'node:fs';
import { basename, extname } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

/**
 * run_worker_first de wrangler.jsonc: las páginas y /api pasan por el Worker; los archivos no,
 * para no gastar las 100,000 peticiones diarias del plan gratis de Cloudflare.
 */
const { config } = ts.parseConfigFileTextToJson('wrangler.jsonc', readFileSync('wrangler.jsonc', 'utf8'));
const rules: string[] = config.assets.run_worker_first;

/** Misma regla que Cloudflare: `*` abarca cualquier profundidad y las negativas ganan. */
const matches = (rule: string, path: string) =>
  new RegExp(`^${rule.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replaceAll('*', '.*')}$`).test(path);
const workerFirst = (path: string) =>
  rules.some((r) => !r.startsWith('!') && matches(r, path)) &&
  !rules.some((r) => r.startsWith('!') && matches(r.slice(1), path));

const PAGE_EXT = new Set(['.astro', '.md', '.mdx']);

describe('run_worker_first', () => {
  it('cabe en el límite de Cloudflare (100 reglas)', () => expect(rules.length).toBeLessThanOrEqual(100));

  it('ninguna regla sobra (wrangler rechaza el deploy si una cubre a otra)', () => {
    const covers = (a: string, b: string) => a !== b && a.endsWith('*') && b.startsWith(a.slice(0, -1));
    expect(rules.filter((b) => rules.some((a) => covers(a, b)))).toEqual([]);
    expect(new Set(rules).size).toBe(rules.length);
  });

  it.each(['/', '/es/', '/projects', '/es/muestras/tierra-alta', '/samples/umbral-nori/', '/demos/inkeleon/app/',
    '/muestras', '/muestras/creditos', '/api/contact', '/pt/nada', '/robots.txt', '/sitemap-index.xml',
    '/cv/Jalil_Munoz_Robles_CV_ES.pdf'])(
    '%s pasa por el Worker', (path) => expect(workerFirst(path)).toBe(true));

  it.each(['/_astro/hero.abc123.js', '/_astro/karla.woff2', '/models/v1/x.glb', '/favicon.svg',
    '/es/muestras/umbral-nori/mapa.svg'])(
    '%s sale directo', (path) => expect(workerFirst(path)).toBe(false));

  it('cada página de la raíz de src/pages pasa por el Worker', () => {
    const roots = readdirSync('src/pages', { withFileTypes: true })
      .filter((f) => (f.isDirectory() ? !['[lang]', 'og'].includes(f.name) : PAGE_EXT.has(extname(f.name))))
      .map((f) => basename(f.name, extname(f.name)))
      .filter((n) => n !== 'index' && n !== '404');
    expect(roots).toContain('about');
    expect(roots.filter((n) => !workerFirst(`/${n}`) || !workerFirst(`/${n}/x`))).toEqual([]);
  });

  it('los archivos de public/ salen directo, salvo CV y textos', () => {
    const files = readdirSync('public', { recursive: true, withFileTypes: true })
      .filter((f) => f.isFile() && f.name !== '_headers')
      .map((f) => `/${`${f.parentPath}/${f.name}`.replaceAll('\\', '/').replace(/^public\//, '')}`);
    expect(files.length).toBeGreaterThan(100);
    expect(files.filter((f) => workerFirst(f) && !f.startsWith('/cv/') && extname(f) !== '.txt')).toEqual([]);
  });
});
