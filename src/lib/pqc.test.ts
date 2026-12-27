import { describe, expect, it } from 'vitest';
import { parseTrace } from './pqc';

const trace = (kex: string) => `fl=1f1\nh=mrjalil.com\nip=203.0.113.7\nts=1798354634.000\nuag=Mozilla/5.0 kex=X25519MLKEM768\ntls=TLSv1.3\nwarp=off\nkex=${kex}\n`;

describe('parseTrace', () => {
  it('X25519MLKEM768 es post-cuántico', () => {
    expect(parseTrace(trace('X25519MLKEM768'))).toEqual({ state: 'pq', kex: 'X25519MLKEM768', tls: 'TLSv1.3' });
  });
  it('el borrador Kyber también', () => expect(parseTrace(trace('X25519Kyber768Draft00')).state).toBe('pq'));
  it.each(['X25519', 'P-256', 'P-384'])('%s es clásico', (k) => expect(parseTrace(trace(k)).state).toBe('classic'));
  it.each(['', 'none', '<b>x</b>'])('sin un valor usable («%s») no afirma nada', (k) => {
    expect(parseTrace(trace(k))).toMatchObject({ state: 'unknown', kex: '' });
  });
  it('una página que no es el diagnóstico no cuenta', () => expect(parseTrace('<!doctype html><h1>404</h1>').state).toBe('unknown'));
});
