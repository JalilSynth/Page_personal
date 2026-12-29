import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import worker, { WORKER_HEADERS } from '../../worker/index';

const env = { TURNSTILE_SECRET: 'ts', RESEND_API_KEY: 'rk', CONTACT_TO: 'destino@example.com', ASSETS: { fetch: async () => new Response('asset', { headers: { 'content-security-policy': 'propia' } }) } };

describe('cabeceras de las respuestas propias del Worker', () => {
  it.each(['https://www.mrjalil.com/x', 'https://x.dev/muestras', 'https://x.dev/api/otro', 'https://x.dev/api/contact'])('%s', async (url) => {
    const r = await worker.fetch(new Request(url), env);
    for (const [k, v] of Object.entries(WORKER_HEADERS)) expect(r.headers.get(k)).toBe(v);
    if (url.includes('/api/')) expect(r.headers.get('cache-control')).toBe('no-store');
  });
  it('conserva Location y Allow', async () => {
    expect((await worker.fetch(new Request('https://www.mrjalil.com/x?a=1'), env)).headers.get('location')).toBe('https://mrjalil.com/x?a=1');
    expect((await worker.fetch(new Request('https://x.dev/api/contact'), env)).headers.get('allow')).toBe('POST');
  });
  it('no toca las cabeceras de los assets', async () => {
    expect((await worker.fetch(new Request('https://x.dev/about/'), env)).headers.get('content-security-policy')).toBe('propia');
  });
});

describe('public/_headers', () => {
  it('cada ruta tiene sus cabeceras (Cloudflare ignora en silencio las que no)', () => {
    const lines = readFileSync('public/_headers', 'utf8').split('\n').filter((l) => l.trim() && !l.startsWith('#'));
    const empty = lines.filter((l, i) => l.startsWith('/') && !lines[i + 1]?.startsWith('  '));
    expect(empty).toEqual([]);
  });
});
