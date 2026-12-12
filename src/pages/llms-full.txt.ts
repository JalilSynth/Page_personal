import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { llmsFullTxt } from '../lib/llms';
import { getPublishedServices } from '../lib/services';
import { inmuebles, INMUEBLES_SLUG } from '../i18n/inmuebles';

export const GET: APIRoute = async () => {
  const projects = (await getCollection('projects')).sort((a, b) => a.data.order - b.data.order).map(({ data }) => data);
  const services = (await getPublishedServices()).map(({ id, data }) => ({ slug: id, title: data.title, tagline: data.tagline }));
  // Inmuebles dinámicos tiene ficha propia (fuera de la colección): se lista igual.
  services.push({ slug: INMUEBLES_SLUG, title: { en: inmuebles.en.page.title, es: inmuebles.es.page.title }, tagline: { en: inmuebles.en.page.lead, es: inmuebles.es.page.lead } });
  return new Response(llmsFullTxt(projects, services), { headers: { 'content-type': 'text/plain; charset=utf-8' } });
};
