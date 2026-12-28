/**
 * Worker del sitio. Corre antes que los assets en las páginas (lista run_worker_first de
 * wrangler.jsonc; imágenes, modelos, JS y demás archivos salen directo, sin invocarlo) para:
 *   - mandar www.mrjalil.com y personal.jalilsynth.workers.dev al dominio canónico
 *     https://mrjalil.com (misma ruta y query): 301 en GET/HEAD, 308 en los demás métodos
 *     (p. ej. POST /api/contact) para que el navegador repita el método y el cuerpo;
 *   - /muestras y /muestras/* → 301 a /es/muestras/* (atajo en español);
 *   - POST /api/contact (fase 1c);
 *   - página 404 en el idioma de la ruta (/es/, /pt/, /fr/, /de/, /zh/, /ja/, /ar/, /hi/, /id/, /ru/; sin prefijo, inglés).
 * Lo demás lo sirven los assets estáticos. Las URLs de vista previa de versiones
 * (<alias>-personal.jalilsynth.workers.dev) no se redirigen.
 */
import { handleContact, type ContactEnv } from '../src/lib/contact';

interface Env extends ContactEnv {
  ASSETS: { fetch(req: Request): Promise<Response> };
}

export const CANONICAL_ORIGIN = 'https://mrjalil.com';
/** Hosts que se redirigen al canónico. */
export const REDIRECT_HOSTS: readonly string[] = ['www.mrjalil.com', 'personal.jalilsynth.workers.dev'];

/** Redirección al dominio canónico, o null si el host ya es el bueno (o es local / vista previa). */
export function canonicalRedirect(req: Request, url: URL): Response | null {
  if (!REDIRECT_HOSTS.includes(url.hostname)) return null;
  const status = req.method === 'GET' || req.method === 'HEAD' ? 301 : 308;
  return Response.redirect(`${CANONICAL_ORIGIN}${url.pathname}${url.search}`, status);
}

/** 301 del atajo /muestras(/…) a /es/muestras(/…), conservando la query. */
export function muestrasRedirect(url: URL): Response | null {
  const p = url.pathname;
  if (p !== '/muestras' && !p.startsWith('/muestras/')) return null;
  return Response.redirect(`${url.origin}/es${p}${url.search}`, 301);
}

/** Prefijo de idioma de una ruta, para elegir la página 404. */
export function notFoundPath(pathname: string): string {
  const m = pathname.match(/^\/(es|pt|fr|de|zh|ja|ar|hi|id|ru)(\/|$)/);
  return m ? `/${m[1]}/404/` : '/404';
}

/** Si el asset no existe, responde con la 404 del idioma (estado 404). */
export async function withNotFound(req: Request, url: URL, assets: Env['ASSETS']): Promise<Response> {
  const res = await assets.fetch(req);
  if (res.status !== 404 || (req.method !== 'GET' && req.method !== 'HEAD')) return res;
  const page = await assets.fetch(new Request(new URL(notFoundPath(url.pathname), url.origin), { method: 'GET' }));
  if (!page.ok) return res;
  // Conserva las cabeceras del asset (las de public/_headers: CSP, etc.).
  const headers = new Headers(page.headers);
  headers.set('cache-control', 'no-store');
  return new Response(req.method === 'HEAD' ? null : page.body, { status: 404, headers });
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    const redirect = canonicalRedirect(req, url) ?? muestrasRedirect(url);
    if (redirect) return redirect;
    if (url.pathname === '/api/contact') return handleContact(req, env);
    if (url.pathname.startsWith('/api/')) return new Response('Not found', { status: 404 });
    return withNotFound(req, url, env.ASSETS);
  },
};
