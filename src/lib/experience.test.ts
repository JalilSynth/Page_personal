import { describe, expect, it } from 'vitest';
import { LANGS, ui } from '../i18n/ui';

describe('presentación: lo que hace, no los años que lleva', () => {
  // Jalil quitó «7 años de Python» el 2026-12-27; en esos dos textos no va ningún conteo de años.
  it.each(LANGS)('%s: la bio y Sobre mí no presumen años de Python', (l) => {
    for (const k of ['home.lead', 'about.intro'] as const) expect(ui[l][k]).not.toMatch(/Python/);
    expect(ui[l]['home.lead']).not.toMatch(/\d/);
  });
});

describe('formación: el título de Física sigue pendiente', () => {
  it.each(LANGS)('%s: ningún texto lo da por obtenido', (l) => {
    const bad = /B\.Sc|licenciad[oa]|licenciatura|bacharel|licence en physique|Bachelor|titulaire d’une/i;
    expect(Object.entries(ui[l]).filter(([, v]) => bad.test([v].flat().join(' '))).map(([k]) => k)).toEqual([]);
  });
});
