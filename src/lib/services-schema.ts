/**
 * Esquema de la colección `services`. Vive aparte de content.config.ts para que las
 * pruebas de Vitest lo usen sin el módulo `astro:content`.
 * Los precios de esta colección son la única fuente: pricing.json se genera de aquí.
 */
import { z } from 'astro/zod';

import type { Lang } from '../i18n/ui';

/**
 * Texto en varios idiomas. en/es son obligatorios; los demás son opcionales en el esquema para que los
 * borradores no tengan que traducirse, pero src/lib/i18n-content.test.ts los exige en todo lo publicado.
 */
const str = z.string().min(1);
export const bilingual = z.object({ en: str, es: str, pt: str.optional(), fr: str.optional(), de: str.optional(), zh: str.optional(), ja: str.optional(), ar: str.optional(), hi: str.optional(), id: str.optional(), ru: str.optional() });
const list = z.array(str).min(1);
const bilingualList = z.object({ en: list, es: list, pt: list.optional(), fr: list.optional(), de: list.optional(), zh: list.optional(), ja: list.optional(), ar: list.optional(), hi: list.optional(), id: list.optional(), ru: list.optional() });
export type Multi<T> = { en: T; es: T } & { [K in Exclude<Lang, 'en' | 'es'>]?: T | undefined };

/** Campo en el idioma pedido; si faltara (solo en borradores), cae al inglés. */
export const tx = <T>(field: Multi<T>, lang: Lang): T => field[lang] ?? field.en;

/** Texto que puede ser un nombre propio (igual en todos los idiomas) o un objeto por idioma (p. ej. títulos de proyectos). */
export const txs = (field: string | Multi<string>, lang: Lang): string => (typeof field === 'string' ? field : tx(field, lang));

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
