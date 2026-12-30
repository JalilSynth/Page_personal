import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { homeSvg, tabSvg } from './logo';

it('el ícono de la pestaña es solo el gato: sin placa de fondo', () => {
  expect(tabSvg()).not.toMatch(/<rect/);
  expect(readFileSync('public/favicon.svg', 'utf8').trim()).toBe(tabSvg());
});
it('el de iOS lleva fondo sólido, porque ahí lo transparente sale negro', () => {
  expect(homeSvg()).toContain('fill="#7fd0f7"');
});
it('el .ico trae 16, 32 y 48', () => {
  const b = readFileSync('public/favicon.ico');
  expect([0, 1, 2].map((i) => b[6 + 16 * i])).toEqual([16, 32, 48]);
});
