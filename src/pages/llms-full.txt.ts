import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { llmsFullTxt } from '../lib/llms';
import { getPublishedServices } from '../lib/services';

export const GET: APIRoute = async () => {
  const projects = (await getCollection('projects')).sort((a, b) => a.data.order - b.data.order).map(({ data }) => data);
  const services = (await getPublishedServices()).map(({ id, data }) => ({ slug: id, title: data.title, tagline: data.tagline }));
  return new Response(llmsFullTxt(projects, services), { headers: { 'content-type': 'text/plain; charset=utf-8' } });
};
