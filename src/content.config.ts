import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { serviceSchema, bilingual as t } from './lib/services-schema';

const projects = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/projects' }),
  schema: z.object({
    order: z.number().int(),
    featured: z.boolean().default(false),
    status: z.enum(['building', 'active', 'research', 'production', 'completed', 'archived']),
    /** Familia para el filtro de Proyectos: agentes de IA, servidores MCP, ML y datos, física, web y contenido. */
    kind: z.enum(['agents', 'mcp', 'ml', 'physics', 'web', 'content']),
    /**
     * Evidencia para el caso de estudio: la cifra principal y la comparación contra baselines,
     * copiadas tal cual del README del repo (nunca redondeadas ni inventadas).
     */
    evidence: z
      .object({
        /** Cifra grande (texto tal cual, p. ej. «0.587»). */
        value: z.string(),
        /** Qué mide la cifra, corto (p. ej. «Hit@5 en FinanceBench»). */
        metric: t,
        /** Lo mismo en una línea para cualquier persona, sin jerga (tarjetas del inicio). */
        short: t.optional(),
        /** Qué significa la cifra en lenguaje llano y contra qué se compara (inicio y caso de estudio). */
        plain: t.optional(),
        /** true si menos es mejor (errores). */
        lowerBetter: z.boolean().default(false),
        /** Barras de la gráfica; `ours` marca la del proyecto y `base` el baseline que se cita en el inicio. */
        bars: z.array(z.object({ label: z.union([z.string(), t]), value: z.number(), ours: z.boolean().default(false), base: z.boolean().default(false) })).min(2),
        /** De dónde sale (benchmark, tamaño, tabla del README). */
        source: t,
      })
      .optional(),
    /** Nombre propio (string) o traducido (objeto por idioma). */
    title: z.union([z.string(), t]),
    tagline: t,
    problem: t,
    approach: t,
    role: t.optional(),
    /** Resultados medidos que Jalil reportó (métricas exactas, sin redondear ni inventar). */
    results: t.optional(),
    /** En qué va el proyecto, con sus palabras. */
    state: t.optional(),
    stack: z.array(z.string()),
    links: z
      .array(z.object({ kind: z.enum(['repo', 'demo', 'site', 'service', 'video', 'channel']), url: z.url() }))
      .default([]),
  }),
});

const services = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/services' }),
  schema: serviceSchema,
});

export const collections = { projects, services };
