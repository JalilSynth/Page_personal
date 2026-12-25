/**
 * Meta description propia de cada página fija (plan docs/plans/2026-12-12-mejoras-venta.md).
 * Antes Sobre mí, Proyectos, Ahora y Contacto repetían la del inicio; ahora cada una lleva
 * el nombre y el rol (lo que se busca) más el párrafo inicial de la página, ya traducido.
 */
import { ui, type Lang } from '../i18n/ui';

export const PAGE_LEADS = {
  about: 'about.lead',
  projects: 'projects.lead',
  quantum: 'quantum.lead',
  activities: 'activities.lead',
  now: 'now.lead',
  contact: 'contact.lead',
} as const;

export type FixedPage = keyof typeof PAGE_LEADS;

export function pageDescription(lang: Lang, page: FixedPage): string {
  const d = ui[lang];
  return `Jalil Muñoz Robles · ${d['meta.role']}. ${d[PAGE_LEADS[page]]}`;
}
