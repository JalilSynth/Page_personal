import { describe, expect, it } from 'vitest';
import preview, { ROBOTS } from '../../worker/preview';

const assets = { fetch: async (r: Request) => new Response(`asset ${new URL(r.url).pathname}`, { status: 200, headers: { 'content-type': 'text/html' } }) };
const env = { ASSETS: assets } as unknown as Parameters<typeof preview.fetch>[1];
const at = (path: string, method = 'GET') => preview.fetch(new Request(`https://personal-preview.example.workers.dev${path}`, { method }), env);

describe('Worker de vista previa', () => {
  it('noindex en páginas, redirecciones y API', async () => {
    for (const r of [await at('/'), await at('/muestras'), await at('/api/contact', 'POST')]) expect(r.headers.get('X-Robots-Tag')).toBe(ROBOTS);
  });
  it('sirve el sitio y conserva las redirecciones', async () => {
    expect(await (await at('/credits')).text()).toBe('asset /credits');
    const r = await at('/muestras');
    expect(r.status).toBe(301);
    expect(r.headers.get('location')).toMatch(/\/es\/muestras$/);
  });
  it('apaga la API: no manda correos desde la vista previa', async () => {
    expect((await at('/api/contact', 'POST')).status).toBe(503);
  });
});
