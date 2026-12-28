/**
 * Calidad mínima de los idiomas añadidos: ninguna frase larga se quedó en inglés, el alemán no tutea,
 * el francés lleva espacio fino antes de ; : ! ? y ninguna cadena está vacía.
 */
import { describe, expect, it } from 'vitest';
import { locales, type ExtraLang } from './bundle';
import { EXTRA_LANGS } from './ui';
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

/** Letras propias de cada escritura: un texto largo sin ninguna se quedó sin traducir. */
const SCRIPT: Partial<Record<ExtraLang, RegExp>> = { zh: /[\u4e00-\u9fff]/, ja: /[\u3040-\u30ff\u4e00-\u9fff]/, ar: /[\u0600-\u06ff]/, hi: /[\u0900-\u097f]/, ru: /[\u0400-\u04ff]/ };

describe.each(EXTRA_LANGS)('locale %s', (lang) => {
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
  const script = SCRIPT[lang];
  if (script) {
    it('las frases están en su propia escritura', () => {
      const words = (s: string) => (s.match(/[A-Za-zÁ-ú]{3,}/g) ?? []).length;
      expect(ls.filter((l) => !script.test(l.value) && words(l.value) >= 5).map((l) => `${l.path}: ${l.value.slice(0, 60)}`)).toEqual([]);
    });
    it('cifras 0-9 y sin controles de dirección invisibles', () => {
      expect(ls.filter((l) => /[\u0660-\u0669\u06f0-\u06f9\u0966-\u096f\u200e\u200f\u202a-\u202e\u2066-\u2069]/.test(l.value)).map((l) => l.path)).toEqual([]);
    });
  }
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
