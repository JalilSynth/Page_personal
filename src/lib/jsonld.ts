/**
 * JSON-LD del sitio: un solo @graph con @id estables (Person, WebSite y la WebPage
 * de cada página). Lo inserta Base.astro. Plan: docs/plans/2026-12-04-seo-persona.md.
 */
import { links, portrait } from './site';

export const ORIGIN = 'https://mrjalil.com';
export const PERSON_ID = `${ORIGIN}/#person`;
export const WEBSITE_ID = `${ORIGIN}/#website`;

/** Etiquetas BCP 47 de los 5 idiomas del sitio (las mismas de <html lang>). */
export const SITE_LANGUAGES = ['en', 'es', 'pt-BR', 'fr-FR', 'de-DE'] as const;

export type PageKind = 'home' | 'about' | 'page';

export interface PageInfo {
  /** Tipo de página: el inicio y Sobre mí apuntan a la persona. */
  kind: PageKind;
  /** URL canónica absoluta. */
  url: string;
  /** Etiqueta BCP 47 del idioma de la página. */
  inLanguage: string;
  name: string;
  description: string;
  /** Rol (jobTitle) y descripción de la persona en el idioma de la página. */
  jobTitle: string;
  personDescription: string;
  /** og:image absoluta de la página. */
  image?: string;
}

export const sameAs = (): string[] => [links.linkedin, links.github, links.youtube, links.jaltus, links.workana].filter((u): u is string => !!u);

export function person(p: Pick<PageInfo, 'jobTitle' | 'personDescription'>) {
  return {
    '@type': 'Person',
    '@id': PERSON_ID,
    name: 'Jalil Muñoz Robles',
    alternateName: ['Jalil', 'mrjalil', 'Jalil Muñoz', 'Mr Jalil'],
    givenName: 'Jalil',
    familyName: 'Muñoz Robles',
    url: `${ORIGIN}/`,
    ...(portrait ? { image: { '@type': 'ImageObject', url: `${ORIGIN}${portrait.src}`, width: portrait.width, height: portrait.height, caption: 'Jalil Muñoz Robles' } } : {}),
    jobTitle: p.jobTitle,
    description: p.personDescription,
    address: { '@type': 'PostalAddress', addressLocality: 'Toluca', addressRegion: 'Estado de México', addressCountry: 'MX' },
    alumniOf: {
      '@type': 'CollegeOrUniversity',
      name: 'Universidad Autónoma del Estado de México',
      alternateName: 'UAEMex',
      url: 'https://www.uaemex.mx/',
    },
    hasCredential: {
      '@type': 'EducationalOccupationalCredential',
      name: 'Licenciatura en Física',
      credentialCategory: 'degree',
      recognizedBy: { '@type': 'CollegeOrUniversity', name: 'Universidad Autónoma del Estado de México' },
    },
    knowsAbout: ['Machine Learning', 'AI Engineering', 'LLMs', 'Forecasting', 'Data Engineering', 'Physics'],
    knowsLanguage: ['es', 'en', 'de'],
    sameAs: sameAs(),
  };
}

export function website() {
  return {
    '@type': 'WebSite',
    '@id': WEBSITE_ID,
    name: 'mrjalil',
    alternateName: 'Jalil Muñoz Robles',
    url: `${ORIGIN}/`,
    publisher: { '@id': PERSON_ID },
    inLanguage: [...SITE_LANGUAGES],
  };
}

export function webpage(p: PageInfo) {
  const self = { '@id': PERSON_ID };
  return {
    '@type': p.kind === 'about' ? 'ProfilePage' : 'WebPage',
    '@id': `${p.url}#webpage`,
    url: p.url,
    name: p.name,
    description: p.description,
    inLanguage: p.inLanguage,
    isPartOf: { '@id': WEBSITE_ID },
    ...(p.image ? { primaryImageOfPage: { '@type': 'ImageObject', url: p.image, width: 1200, height: 630 } } : {}),
    // Inicio y Sobre mí tratan de la persona.
    ...(p.kind === 'page' ? {} : { about: self, mainEntity: self }),
  };
}

/** Grafo completo de una página. `extra`: nodos propios de la página (p. ej. un Service), al final. */
export function graph(p: PageInfo, extra: Record<string, unknown>[] = []) {
  return { '@context': 'https://schema.org', '@graph': [person(p), website(), webpage(p), ...extra] };
}

export interface ServiceInfo {
  /** URL canónica absoluta de la ficha del servicio. */
  url: string;
  name: string;
  description: string;
  serviceType: string;
  inLanguage: string;
  audience: readonly string[];
  image?: string;
}

/**
 * Nodo Service de una ficha sin precios (no lleva `offers`): lo da Jalil (Person) y se describe en la
 * WebPage de la misma URL. Lo usa la ficha de Inmuebles dinámicos.
 */
export function service(s: ServiceInfo) {
  return {
    '@type': 'Service',
    '@id': `${s.url}#service`,
    name: s.name,
    description: s.description,
    serviceType: s.serviceType,
    url: s.url,
    inLanguage: s.inLanguage,
    provider: { '@id': PERSON_ID },
    mainEntityOfPage: { '@id': `${s.url}#webpage` },
    audience: s.audience.map((audienceType) => ({ '@type': 'Audience', audienceType })),
    ...(s.image ? { image: s.image } : {}),
  };
}
