/** Tarjetas OG con los títulos reales de los proyectos destacados (colección `projects`). Lo usan Base.astro y el endpoint PNG. */
import { getCollection } from 'astro:content';
import { LANGS, type Lang } from '../i18n/ui';
import { txs } from './services-schema';
import { ogCards, type OgCard } from './og';

let memo: Promise<Record<string, OgCard>> | null = null;

export function allOgCards(): Promise<Record<string, OgCard>> {
  memo ??= (async () => {
    const featured = (await getCollection('projects')).filter((p) => p.data.featured).sort((a, b) => a.data.order - b.data.order).slice(0, 4);
    const titles = Object.fromEntries(LANGS.map((l) => [l, featured.map((p) => txs(p.data.title, l))])) as Record<Lang, string[]>;
    return ogCards(titles);
  })();
  return memo;
}
