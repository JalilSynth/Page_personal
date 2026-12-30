/**
 * Worker de vista previa (`personal-preview`, solo workers.dev; config en wrangler.preview.jsonc).
 * Sirve el mismo build que el sitio con dos cambios:
 *   - X-Robots-Tag: noindex, nofollow en todas las respuestas (redirecciones y 404 incluidas);
 *   - /api/* responde 503: la vista previa no tiene secretos ni límite de tasa, y el formulario
 *     no debe mandar correos desde aquí.
 * Se borra con `npx wrangler delete --config wrangler.preview.jsonc` cuando Jalil apruebe o
 * descarte la vista previa.
 */
import site, { secured } from './index';

type SiteEnv = Parameters<typeof site.fetch>[1];

export const ROBOTS = 'noindex, nofollow';

export function noindex(res: Response): Response {
  const headers = new Headers(res.headers);
  headers.set('X-Robots-Tag', ROBOTS);
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}

export default {
  async fetch(req: Request, env: SiteEnv): Promise<Response> {
    const url = new URL(req.url);
    if (url.pathname.startsWith('/api/')) return noindex(secured(new Response('Deshabilitado en la vista previa', { status: 503 }), true));
    return noindex(await site.fetch(req, env));
  },
};
