import { describe, expect, it } from 'vitest';
import { prefillMessage } from './contact-prefill';

const labels = { service: 'Servicio', package: 'Paquete' };

describe('prefillMessage', () => {
  it('antepone servicio y paquete', () => {
    expect(prefillMessage('?service=forecasting&package=standard', labels)).toBe('Servicio: forecasting\nPaquete: standard\n\n');
  });
  it('acepta solo el servicio', () => {
    expect(prefillMessage('?service=seo', labels)).toBe('Servicio: seo\n\n');
  });
  it('sin parámetros no escribe nada', () => {
    expect(prefillMessage('', labels)).toBe('');
    expect(prefillMessage('?package=basic', labels)).toBe('');
  });
  it('ignora valores con forma de slug inválida', () => {
    expect(prefillMessage('?service=<script>', labels)).toBe('');
    expect(prefillMessage('?service=seo&package=a%0Ab', labels)).toBe('Servicio: seo\n\n');
  });
});
