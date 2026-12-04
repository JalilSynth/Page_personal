/**
 * Worker del sitio: sirve los assets estáticos y solo atiende /api/* por código
 * (run_worker_first en wrangler.jsonc). Fase 1c: POST /api/contact.
 * /muestras y /muestras/* responden 301 a /es/muestras/* (atajo en español).
 */
import { handleContact, type ContactEnv } from '../src/lib/contact';

interface Env extends ContactEnv {
  ASSETS: { fetch(req: Request): Promise<Response> };
}

/** 301 del atajo /muestras(/…) a /es/muestras(/…), conservando la query. */
export function muestrasRedirect(url: URL): Response | null {
  const p = url.pathname;
  if (p !== '/muestras' && !p.startsWith('/muestras/')) return null;
  return Response.redirect(`${url.origin}/es${p}${url.search}`, 301);
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    const redirect = muestrasRedirect(url);
    if (redirect) return redirect;
    if (url.pathname === '/api/contact') return handleContact(req, env);
    if (url.pathname.startsWith('/api/')) return new Response('Not found', { status: 404 });
    return env.ASSETS.fetch(req);
  },
};
