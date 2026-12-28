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
  it('www.mrjalil.com y workers.dev: 301 a https://mrjalil.com con ruta y query', async () => {
    for (const host of ['www.mrjalil.com', 'personal.jalilsynth.workers.dev']) {
      const r = await worker.fetch(new Request(`https://${host}/es/services/websites?x=1`), env);
      expect(r.status).toBe(301);
      expect(r.headers.get('location')).toBe('https://mrjalil.com/es/services/websites?x=1');
    }
  });
  it('POST /api/contact desde www o workers.dev: 308 (conserva método y cuerpo)', async () => {
    const r = await worker.fetch(new Request('https://personal.jalilsynth.workers.dev/api/contact', { method: 'POST', body: 'a=1' }), env);
    expect(r.status).toBe(308);
    expect(r.headers.get('location')).toBe('https://mrjalil.com/api/contact');
  });
  it('mrjalil.com, vistas previas y localhost no se redirigen', async () => {
    for (const u of ['https://mrjalil.com/', 'https://muestras-c-personal.jalilsynth.workers.dev/', 'http://localhost:4321/']) {
      expect((await worker.fetch(new Request(u), env)).status).toBe(200);
    }
  });
  it('workers.dev/muestras: primero al canónico (sin saltarse el 301 de /muestras después)', async () => {
    const r = await worker.fetch(new Request('https://personal.jalilsynth.workers.dev/muestras'), env);
    expect(r.headers.get('location')).toBe('https://mrjalil.com/muestras');
    const r2 = await worker.fetch(new Request('https://mrjalil.com/muestras'), env);
    expect(r2.headers.get('location')).toBe('https://mrjalil.com/es/muestras');
  });
  it('/api/contact solo acepta POST', async () => {
    expect((await worker.fetch(new Request('https://x.dev/api/contact'), env)).status).toBe(405);
  });
});

describe('404 por idioma', () => {
  const assets = {
    fetch: async (r: Request) => {
      const p = new URL(r.url).pathname;
      const pages: Record<string, string> = { '/404': 'en404', '/pt/404/': 'pt404', '/de/404/': 'de404', '/es/404/': 'es404', '/fr/404/': 'fr404', '/ar/404/': 'ar404', '/id/404/': 'id404' };
      return p in pages ? new Response(pages[p], { status: 200, headers: { 'content-type': 'text/html' } }) : new Response('', { status: 404 });
    },
  };
  it.each([
    ['/nada', 'en404'],
    ['/pt/nada', 'pt404'],
    ['/de/services/nada', 'de404'],
    ['/es/x', 'es404'],
    ['/fr', 'fr404'],
    ['/ar/nada', 'ar404'],
    ['/id', 'id404'],
    ['/idea', 'en404'],
    ['/portfolio', 'en404'],
  ])('%s → %s con estado 404', async (path, body) => {
    const r = await worker.fetch(new Request(`https://mrjalil.com${path}`), { ...env, ASSETS: assets });
    expect(r.status).toBe(404);
    expect(await r.text()).toBe(body);
  });
});
