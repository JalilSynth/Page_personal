import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { buildPricing } from '../lib/pricing';

/** Única fuente de precios: se genera en el build desde la colección `services`. */
export const GET: APIRoute = async () => {
  const entries = await getCollection('services');
  return new Response(JSON.stringify(buildPricing(entries), null, 2) + '\n', {
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
};
