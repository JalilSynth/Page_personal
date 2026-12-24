import { describe, expect, it } from 'vitest';
import { LANGS, ui } from '../i18n/ui';
import { fullYears, PYTHON_SINCE, pythonYears } from './experience';

describe('años de experiencia', () => {
  it('cuenta años completos', () => {
    expect(fullYears(PYTHON_SINCE, new Date('2026-12-24T12:00:00Z'))).toBe(7);
    expect(fullYears(PYTHON_SINCE, new Date('2027-01-15T12:00:00Z'))).toBe(7);
    expect(fullYears(PYTHON_SINCE, new Date('2027-12-23T12:00:00Z'))).toBe(7);
    expect(fullYears(PYTHON_SINCE, new Date('2027-12-24T12:00:00Z'))).toBe(8);
  });
  it.each(LANGS)('%s: la bio y Sobre mí usan el número calculado', (l) => {
    for (const k of ['home.lead', 'about.intro'] as const) expect(ui[l][k]).toContain(String(pythonYears));
  });
});

describe('formación: el título de Física sigue pendiente', () => {
  it.each(LANGS)('%s: ningún texto lo da por obtenido', (l) => {
    const bad = /B\.Sc|licenciad[oa]|licenciatura|bacharel|licence en physique|Bachelor|titulaire d’une/i;
    expect(Object.entries(ui[l]).filter(([, v]) => bad.test([v].flat().join(' '))).map(([k]) => k)).toEqual([]);
  });
});
