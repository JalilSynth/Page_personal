/**
 * Calidad mínima de pt/fr/de: ninguna frase larga se quedó en inglés, el alemán no tutea,
 * el francés lleva espacio fino antes de ; : ! ? y ninguna cadena está vacía.
 */
import { describe, expect, it } from 'vitest';
import { locales } from './bundle';
import { pt } from './locales/pt';

type Leaf = { path: string; value: string };
function leaves(node: unknown, path = ''): Leaf[] {
  if (typeof node === 'string') return [{ path, value: node }];
  if (typeof node === 'function') return [{ path, value: String((node as (n: string) => string)('X')) }];
  if (Array.isArray(node)) return node.flatMap((n, i) => leaves(n, `${path}[${i}]`));
  if (node && typeof node === 'object') return Object.entries(node).flatMap(([k, v]) => leaves(v, path ? `${path}.${k}` : k));
  return [];
}

// La forma de referencia: misma estructura que el inglés (la plantilla nació del inglés).
const shape = leaves(pt).map((l) => l.path);

describe.each(['pt', 'fr', 'de'] as const)('locale %s', (lang) => {
  const ls = leaves(locales[lang]);
  it('misma estructura que los demás idiomas', () => {
    expect(ls.map((l) => l.path)).toEqual(shape);
  });
  it('sin cadenas vacías', () => {
    expect(ls.filter((l) => !l.value.trim()).map((l) => l.path)).toEqual([]);
  });
  it('sin frases en inglés sin traducir', () => {
    const english = /\b(the|and|with|your|you|for|this|that|are|from|which)\b/gi;
    const suspicious = ls.filter((l) => (l.value.match(english) ?? []).length >= 3).map((l) => `${l.path}: ${l.value.slice(0, 60)}`);
    expect(suspicious).toEqual([]);
  });
  if (lang === 'de') {
    it('alemán con «Sie», nunca «du»', () => {
      const du = /\b(du|dich|dir|dein|deine|deinen|deinem|deiner|euch|euer)\b/;
      expect(ls.filter((l) => du.test(l.value)).map((l) => l.path)).toEqual([]);
    });
  }
  if (lang === 'fr') {
    it('francés: espacio fino (U+202F o U+00A0) antes de ; : ! ?', () => {
      const bad = ls.filter((l) => /[^\s  \d][;:!?](\s|$)/.test(l.value) && !/https?:/.test(l.value)).map((l) => `${l.path}: ${l.value.slice(0, 60)}`);
      expect(bad).toEqual([]);
    });
  }
});
