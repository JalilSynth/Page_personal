import { describe, expect, it } from 'vitest';
import { readCurrency } from './currency';

const store = (v: string | null) => ({ getItem: () => v });

describe('readCurrency', () => {
  it('usa la elección guardada', () => {
    expect(readCurrency('es', store('usd'))).toBe('usd');
    expect(readCurrency('en', store('mxn'))).toBe('mxn');
  });
  it('sin elección válida, MXN en español y USD en inglés', () => {
    expect(readCurrency('es', store(null))).toBe('mxn');
    expect(readCurrency('en', store('eur'))).toBe('usd');
    expect(readCurrency('en', null)).toBe('usd');
  });
  it('si localStorage lanza, usa el valor por defecto', () => {
    expect(readCurrency('es', { getItem: () => { throw new Error('bloqueado'); } })).toBe('mxn');
  });
});
