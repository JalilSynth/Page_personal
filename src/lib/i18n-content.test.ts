/**
 * Todo lo publicado tiene todos los idiomas: servicios no borrador, todas las actividades y todos los proyectos. Recorre el YAML
 * y, en cada objeto de texto multilingüe (tiene `en` y `es`), exige los demás idiomas (EXTRA_LANGS) no vacíos y,
 * en listas, con el mismo número de elementos que el inglés.
 */
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { EXTRA_LANGS } from '../i18n/ui';

const EXTRA = EXTRA_LANGS;

function missing(node: unknown, path: string, out: string[]): void {
  if (Array.isArray(node)) return node.forEach((n, i) => missing(n, `${path}[${i}]`, out));
  if (!node || typeof node !== 'object') return;
  const o = node as Record<string, unknown>;
  if ('en' in o && 'es' in o) {
    for (const l of EXTRA) {
      const v = o[l];
      const ok = Array.isArray(o.en)
        ? Array.isArray(v) && v.length === (o.en as unknown[]).length && v.every((x) => typeof x === 'string' && x.trim())
        : typeof v === 'string' && v.trim().length > 0;
      if (!ok) out.push(`${path}.${l}`);
    }
    return;
  }
  for (const [k, v] of Object.entries(o)) missing(v, path ? `${path}.${k}` : k, out);
}

const load = (dir: string) =>
  readdirSync(dir)
    .filter((f) => f.endsWith('.yaml'))
    .map((f) => ({ file: f, data: parse(readFileSync(`${dir}/${f}`, 'utf8')) as Record<string, unknown> }));

describe('contenido traducido (todos los idiomas añadidos)', () => {
  for (const { file, data } of load('src/content/services').filter((x) => !x.data.draft)) {
    it(`servicio publicado ${file}`, () => {
      const out: string[] = [];
      missing(data, '', out);
      expect(out).toEqual([]);
    });
  }
  for (const { file, data } of load('src/content/activities')) {
    it(`actividad ${file}`, () => {
      const out: string[] = [];
      missing(data, '', out);
      expect(out).toEqual([]);
    });
  }
  for (const { file, data } of load('src/content/projects')) {
    it(`proyecto ${file}`, () => {
      const out: string[] = [];
      missing(data, '', out);
      expect(out).toEqual([]);
    });
  }
});
