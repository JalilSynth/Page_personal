import { getCollection, type CollectionEntry } from 'astro:content';
import { DIVISIONS, type Division } from './services-schema';

export type ServiceEntry = CollectionEntry<'services'>;

/** Servicios publicados (sin `draft`), por división y orden. */
export async function getPublishedServices(): Promise<ServiceEntry[]> {
  const all = await getCollection('services', ({ data }) => !data.draft);
  return all.sort(
    (a, b) => DIVISIONS.indexOf(a.data.division) - DIVISIONS.indexOf(b.data.division) || a.data.order - b.data.order,
  );
}

/** Divisiones que tienen al menos un servicio publicado. */
export function groupByDivision(entries: ServiceEntry[]): Array<{ division: Division; items: ServiceEntry[] }> {
  return DIVISIONS.map((division) => ({ division, items: entries.filter((e) => e.data.division === division) })).filter(
    (g) => g.items.length > 0,
  );
}
