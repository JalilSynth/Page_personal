import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { serviceSchema, bilingual as t } from './lib/services-schema';
import { QUANTUM_GROUPS } from './lib/quantum';

const projects = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/projects' }),
  schema: ({ image }) => z.object({
    order: z.number().int(),
    featured: z.boolean().default(false),
    /** Sección del inicio donde sale la tarjeta (con featured: true): ingeniería de IA o datos y riesgo. */
    home: z.enum(['ai', 'data']).optional(),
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
    /** Obligatorios, salvo en los proyectos de Quantum + AI (ver `quantum`). */
    problem: t.optional(),
    approach: t.optional(),
    role: t.optional(),
    /** Resultados medidos que Jalil reportó (métricas exactas, sin redondear ni inventar). */
    results: t.optional(),
    /** Versión de una línea de `results` para la tarjeta del inicio. */
    short: t.optional(),
    /** En qué va el proyecto, con sus palabras. */
    state: t.optional(),
    stack: z.array(z.string()),
    links: z
      .array(z.object({ kind: z.enum(['repo', 'demo', 'site', 'service', 'video', 'channel']), url: z.url() }))
      .default([]),
    /**
     * Quantum + AI (/quantum-ai): con este bloque, el proyecto sale ahí y ya no en Proyectos.
     * Para sumar una tarjeta basta un YAML nuevo y su gráfica en src/assets/quantum/.
     * Receta en docs/features/2026-12-24-quantum-ai.md.
     */
    quantum: z
      .object({
        group: z.enum(QUANTUM_GROUPS),
        /** La pregunta que responde el proyecto. */
        question: t,
        /** Cifra grande y qué mide, tal cual del README. Sin cifra publicable, se omiten las dos. */
        value: z.string().optional(),
        metric: t.optional(),
        result: t,
        /** Línea de límites: siempre visible. */
        limits: t,
        figures: z.array(z.object({ src: image(), alt: t })).default([]),
      })
      .optional(),
  }).refine((p) => p.quantum || (p.problem && p.approach), 'faltan problem y approach')
    .refine((p) => !p.quantum || !p.quantum.value === !p.quantum.metric, 'value y metric van juntos'),
});

const services = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/services' }),
  schema: serviceSchema,
});

export const collections = { projects, services };
