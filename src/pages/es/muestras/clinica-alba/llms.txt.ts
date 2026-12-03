import type { APIRoute } from 'astro';
import { llmsTxt } from '../../../../lib/clinica-alba';

export const GET: APIRoute = ({ site }) =>
  new Response(llmsTxt(site!.origin), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
