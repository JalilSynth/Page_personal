/**
 * Worker del sitio: sirve los assets estáticos y solo atiende /api/* por código
 * (run_worker_first en wrangler.jsonc). Fase 1c: POST /api/contact.
 */
import { handleContact, type ContactEnv } from '../src/lib/contact';

interface Env extends ContactEnv {
  ASSETS: { fetch(req: Request): Promise<Response> };
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (url.pathname === '/api/contact') return handleContact(req, env);
    if (url.pathname.startsWith('/api/')) return new Response('Not found', { status: 404 });
    return env.ASSETS.fetch(req);
  },
};
