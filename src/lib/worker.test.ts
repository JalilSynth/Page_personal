import { describe, expect, it } from 'vitest';
import worker from '../../worker/index';

const env = {
  TURNSTILE_SECRET: 'ts',
  RESEND_API_KEY: 'rk',
  CONTACT_TO: 'destino@example.com',
  ASSETS: { fetch: async () => new Response('asset', { status: 200 }) },
};

describe('Worker', () => {
  it('sirve assets fuera de /api', async () => {
    const r = await worker.fetch(new Request('https://x.dev/contact/'), env);
    expect(await r.text()).toBe('asset');
  });
  it('404 en rutas /api desconocidas', async () => {
    expect((await worker.fetch(new Request('https://x.dev/api/otro'), env)).status).toBe(404);
  });
  it('/muestras responde 301 a /es/muestras', async () => {
    const r = await worker.fetch(new Request('https://x.dev/muestras'), env);
    expect(r.status).toBe(301);
    expect(r.headers.get('location')).toBe('https://x.dev/es/muestras');
  });
  it('/muestras/* conserva ruta y query en el 301', async () => {
    const r = await worker.fetch(new Request('https://x.dev/muestras/tierra-alta/carrito?x=1'), env);
    expect(r.status).toBe(301);
    expect(r.headers.get('location')).toBe('https://x.dev/es/muestras/tierra-alta/carrito?x=1');
  });
  it('no redirige rutas parecidas', async () => {
    expect((await worker.fetch(new Request('https://x.dev/muestrasx'), env)).status).toBe(200);
    expect((await worker.fetch(new Request('https://x.dev/es/muestras'), env)).status).toBe(200);
  });
  it('/api/contact solo acepta POST', async () => {
    expect((await worker.fetch(new Request('https://x.dev/api/contact'), env)).status).toBe(405);
  });
});
