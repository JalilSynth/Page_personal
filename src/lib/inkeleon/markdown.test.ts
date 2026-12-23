import { describe, expect, it } from 'vitest';
import { toMarkdown } from './markdown';
import fixtures from './markdown.fixtures.json';

/** La salida esperada la escribió app/export.py del repo inkeleon (2767a96) con los mismos textos. */
describe('Markdown de Inkeleon', () => {
  fixtures.forEach(({ html, markdown }, i) => it(`da lo mismo que el original en Python (${i + 1})`, () => expect(toMarkdown(html)).toBe(markdown)));
});
