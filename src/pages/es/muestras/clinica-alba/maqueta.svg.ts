import type { APIRoute } from 'astro';
import { posterSvg } from '../../../../lib/clinica-alba-maqueta';

/** Póster estático de la maqueta (último punto del recorrido: el consultorio). Respaldo y primer pintado. */
export const GET: APIRoute = () =>
  new Response(posterSvg(), { headers: { 'Content-Type': 'image/svg+xml; charset=utf-8' } });
