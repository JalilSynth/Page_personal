import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { serviceSchema, bilingual as t } from './lib/services-schema';

const projects = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/projects' }),
  schema: z.object({
    order: z.number().int(),
    featured: z.boolean().default(false),
    status: z.enum(['active', 'research', 'production', 'completed', 'archived']),
    kind: z.enum(['ml', 'physics', 'outreach', 'content']),
    /** Nombre propio (string) o traducido (objeto por idioma). */
    title: z.union([z.string(), t]),
    tagline: t,
    problem: t,
    approach: t,
    role: t.optional(),
    stack: z.array(z.string()),
    links: z
      .array(z.object({ kind: z.enum(['repo', 'demo', 'site', 'video', 'channel']), url: z.url() }))
      .default([]),
  }),
});

const services = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/services' }),
  schema: serviceSchema,
});

export const collections = { projects, services };
