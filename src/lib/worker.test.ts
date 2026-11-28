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
  it('/api/contact solo acepta POST', async () => {
    expect((await worker.fetch(new Request('https://x.dev/api/contact'), env)).status).toBe(405);
  });
});
