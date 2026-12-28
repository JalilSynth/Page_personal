/**
 * Tarjetas para redes (og:image / twitter:image) por página: qué dice cada una y en qué URL vive.
 * Solo textos que ya están en el sitio (diccionarios, colecciones y catálogo de muestras): nada
 * de afirmaciones nuevas. Las dibuja src/lib/og-render.ts y las sirve, ya en PNG, el endpoint
 * estático src/pages/og/v3/[...card].jpg.ts en el build. Plan: docs/plans/2026-12-12-mejoras-venta.md.
 */
import { ui, LANGS, type Lang } from '../i18n/ui';
import { stripLang, href, samplesPath } from '../i18n/utils';
import { samplesIndexT, sampleBarT } from '../i18n/components';
import { samples, type SampleSlug } from './samples';

export interface OgCard {
  /** Etiqueta pequeña de arriba (se pinta en mayúsculas). */
  eyebrow: string;
  /** Título grande; con arreglo, cada elemento es una línea fija. */
  title: string | string[];
  /** Línea de color bajo el título. */
  subtitle: string;
  /** Pie: dominio y ruta. */
  footer: string;
  /** Texto alternativo (og:image:alt / twitter:image:alt). */
  alt: string;
  /** Idioma del texto: decide las fuentes (og-assets.ts). */
  lang: Lang;
}

/** Páginas con tarjeta propia en todos los idiomas. El inicio usa la clave del idioma (`en`, `es`…). */
export const OG_PAGES = ['about', 'quantum-ai', 'activities', 'projects', 'services', 'contact', 'samples'] as const;
export type OgPage = (typeof OG_PAGES)[number];

const NAME = 'Jalil Muñoz Robles';
const NAME_LINES = ['Jalil', 'Muñoz Robles'];
const domain = (path: string) => `mrjalil.com${path === '/' ? '' : path}`;

/**
 * URL pública (ruta) de la tarjeta con esa clave. La carpeta es la versión (v3 desde 2026-12-24, titular
 * de Quantum ML y seguridad post-cuántica): las redes guardan la imagen por URL, así que un diseño nuevo va en carpeta nueva.
 */
export const ogUrl = (key: string): string => `/og/v3/${key}.jpg`;

/** Tipo MIME de una imagen OG por su extensión (las tarjetas son JPEG; una página puede pasar su PNG). */
export const ogType = (path: string): string => (/\.png$/i.test(path) ? 'image/png' : 'image/jpeg');

/** Clave de la tarjeta de un sitio de muestra (las muestras solo existen en español). */
export const ogSampleKey = (slug: SampleSlug): string => `es/samples/${slug}`;

/**
 * Clave de la tarjeta para una ruta del sitio principal. Las páginas sin tarjeta propia
 * (Ahora, créditos, demos, 404, resultado del formulario) usan la del inicio de su idioma.
 */
export function ogKey(lang: Lang, pathname: string): string {
  const p = stripLang(pathname).replace(/\/+$/, '') || '/';
  if (p === '/about' || p === '/quantum-ai' || p === '/activities' || p === '/projects' || p === '/contact') return `${lang}${p}`;
  if (p === '/services' || p.startsWith('/services/')) return `${lang}/services`;
  if (p === '/samples' || (lang === 'es' && p === '/muestras')) return `${lang}/samples`;
  return lang;
}

/** Primera frase de un texto (hasta «:», «.» o «;», o sus equivalentes en cada escritura), para que la tarjeta no cargue párrafos. */
export const firstClause = (s: string): string => s.split(/[:.;؛]\s|[：。；।]/)[0]!.replace(/[:.;؛]$/, '').trim();

/**
 * Todas las tarjetas, por clave. `featured`: títulos de los proyectos destacados en cada idioma,
 * en orden (los pasa el endpoint desde la colección `projects`).
 */
export function ogCards(featured: Record<Lang, string[]>): Record<string, OgCard> {
  const cards: Record<string, OgCard> = {};
  for (const lang of LANGS) {
    const t = ui[lang];
    const url = (p: string) => domain(href(lang, p));
    cards[lang] = { lang, eyebrow: 'mrjalil', title: NAME_LINES, subtitle: t['home.subtitle'], footer: 'mrjalil.com', alt: `${NAME} · ${t['home.subtitle']}` };
    cards[`${lang}/about`] = { lang, eyebrow: t['nav.about'], title: NAME_LINES, subtitle: t['about.roles'], footer: url('/about'), alt: `${t['nav.about']} · ${NAME} · ${t['about.roles']}` };
    cards[`${lang}/quantum-ai`] = { lang, eyebrow: NAME, title: t['quantum.title'], subtitle: t['quantum.lead'], footer: url('/quantum-ai'), alt: `${t['quantum.title']} · ${NAME}: ${t['quantum.lead']}` };
    cards[`${lang}/activities`] = { lang, eyebrow: NAME, title: t['activities.title'], subtitle: t['activities.lead'], footer: url('/activities'), alt: `${t['activities.title']} · ${NAME}: ${t['activities.lead']}` };
    const list = featured[lang].join(' · ');
    cards[`${lang}/projects`] = { lang, eyebrow: NAME, title: t['nav.projects'], subtitle: list, footer: url('/projects'), alt: `${t['nav.projects']} · ${NAME}: ${list}` };
    const divs = `${t['services.div.data-ai']} · ${t['services.div.web']}`;
    cards[`${lang}/services`] = { lang, eyebrow: NAME, title: t['nav.services'], subtitle: divs, footer: url('/services'), alt: `${t['nav.services']} · ${NAME}: ${divs}` };
    cards[`${lang}/contact`] = { lang, eyebrow: NAME, title: t['nav.contact'], subtitle: t['contact.lead'], footer: url('/contact'), alt: `${t['nav.contact']} · ${NAME}: ${t['contact.lead']}` };
    const S = samplesIndexT(lang);
    const lead = firstClause(S.lead);
    cards[`${lang}/samples`] = { lang, eyebrow: S.eyebrow, title: S.title, subtitle: lead, footer: domain(samplesPath(lang)), alt: `${S.title} · ${NAME}: ${lead}` };
  }
  const by = sampleBarT('es').by;
  for (const s of samples) {
    cards[ogSampleKey(s.slug)] = { lang: 'es', eyebrow: by, title: s.name, subtitle: s.sector.es, footer: domain(s.url), alt: `${s.name} · ${s.sector.es} · ${by}` };
  }
  return cards;
}
