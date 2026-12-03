/**
 * Esquema de la colección `services`. Vive aparte de content.config.ts para que las
 * pruebas de Vitest lo usen sin el módulo `astro:content`.
 * Los precios de esta colección son la única fuente: pricing.json se genera de aquí.
 */
import { z } from 'astro/zod';

export const bilingual = z.object({ en: z.string().min(1), es: z.string().min(1) });
const bilingualList = z.object({ en: z.array(z.string().min(1)).min(1), es: z.array(z.string().min(1)).min(1) });

export const DIVISIONS = ['data-ai', 'web', 'content', 'growth'] as const;
export type Division = (typeof DIVISIONS)[number];

/** Precio en una moneda. `amount` es el cobro inicial o, si hay `per`, el recurrente. */
export const money = z.object({
  amount: z.number().nonnegative(),
  /** Periodicidad del propio `amount`: '/mes' o '/cita que asiste'. */
  per: z.enum(['month', 'appointment']).optional(),
  /** Mensualidad aparte (p. ej. «34,900 + 2,900/mes»). */
  monthly: z.number().positive().optional(),
  /** `plus` suma la mensualidad al cobro inicial; `or` la ofrece como alternativa. */
  monthlyJoin: z.enum(['plus', 'or']).default('plus'),
  /** Texto de comisión o cotización: «+ 15 %», «cotización». */
  extra: bilingual.optional(),
  /** Precio por definir: se muestra «Cotización» / «Quote» y `amount` (0) no cuenta para el «desde». */
  quote: z.boolean().optional(),
});
export type Money = z.infer<typeof money>;

export const pkg = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: bilingual,
  mxn: money,
  usd: money,
  note: bilingual.optional(),
  /** Complemento (p. ej. monitoreo mensual): nunca define el «desde»; se muestra aparte. */
  addon: z.boolean().default(false),
  deliverables: bilingualList,
});

export const serviceSchema = z.object({
  division: z.enum(DIVISIONS),
  order: z.number().int(),
  /** Borrador: se construye pero no genera páginas ni aparece en el índice. */
  draft: z.boolean().default(false),
  title: bilingual,
  tagline: bilingual,
  problem: bilingual,
  process: z.array(bilingual).min(3).max(4),
  metric: z.object({ label: bilingual, how: bilingual }),
  packages: z.array(pkg).min(1),
  notes: z.array(bilingual).default([]),
  /** Muestra el bloque GEO/AEO (componente GeoBlock) en la ficha. */
  geo: z.boolean().default(false),
  /** Slug de una demo en /demos/<slug>; se omite hasta que exista. */
  /** Muestra la sección «Sitios de muestra» con enlace a /samples. */
  samples: z.boolean().default(false),
  demo: z.string().regex(/^[a-z0-9-]+$/).optional(),
  tools: z.array(z.string().min(1)).min(1),
  faq: z.array(z.object({ q: bilingual, a: bilingual })).min(2),
});
export type ServiceData = z.infer<typeof serviceSchema>;
