/** Lo más reciente (carruseles de Actividades y Proyectos): fecha en que se sumó al sitio (`added` en cada YAML). */
import type { ImageMetadata } from 'astro';

/** Cuántos elementos muestra cada carrusel. */
export const RECENT_MAX = 6;

type Dated = { id: string; data: { added: Date; order: number } };

/** Del más nuevo al más viejo. El mismo día, primero el de `order` más alto, que es el que se sumó al final. */
export const newest = <T extends Dated>(items: readonly T[], max = RECENT_MAX): T[] =>
  [...items]
    .sort((a, b) => b.data.added.getTime() - a.data.added.getTime() || b.data.order - a.data.order || a.id.localeCompare(b.id))
    .slice(0, max);

/** Una lámina del carrusel. Sin `image` se ve la cifra (`big`) y, si tampoco hay, la etiqueta en grande. */
export interface RecentSlide {
  id: string;
  href: string;
  /** Serie de la actividad o tipo de proyecto. */
  label: string;
  added: Date;
  title: string;
  text: string;
  image?: { src: ImageMetadata; alt: string } | undefined;
  big?: { value: string; metric: string } | undefined;
}
