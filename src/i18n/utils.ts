import { ui, defaultLang, LANGS, type Lang, type UIKey, type UIDict } from './ui';

export function useT(lang: Lang) {
  return <K extends UIKey>(key: K): UIDict[K] => ui[lang][key];
}

/** Ruta localizada: path sin prefijo de idioma, p. ej. '/about'. */
export function href(lang: Lang, path: string): string {
  const clean = path === '/' ? '' : path.replace(/\/$/, '');
  return lang === defaultLang ? clean || '/' : `/${lang}${clean}` || `/${lang}`;
}

const PREFIX = new RegExp(`^/(${LANGS.filter((l) => l !== defaultLang).join('|')})(/.*)?$`);

/** Quita el prefijo de idioma de una ruta para obtener su equivalente. */
export function stripLang(pathname: string): string {
  const m = pathname.match(PREFIX);
  return m ? m[2] || '/' : pathname;
}

/** Idioma de una ruta según su prefijo (/es, /pt, /fr, /de); sin prefijo, inglés. */
export function langOf(pathname: string): Lang {
  const m = pathname.match(PREFIX);
  return (m?.[1] as Lang | undefined) ?? defaultLang;
}

/** Índice de sitios de muestra: /samples, /es/muestras, /pt/samples, … */
export const samplesPath = (lang: Lang): string => (lang === 'es' ? '/es/muestras' : href(lang, '/samples'));

/** Rutas de la misma página en cada idioma: las explícitas (`paths`) o el patrón /<lang>/<ruta>. */
export function altPaths(path: string, paths?: Partial<Record<Lang, string>>): Record<Lang, string> {
  return Object.fromEntries(LANGS.map((l) => [l, paths ? (paths[l] ?? href(l, '/')) : href(l, path)])) as Record<Lang, string>;
}

/**
 * URL absoluta de una página como la sirve Cloudflare: con «/» final (las páginas son carpetas con
 * index.html y la versión sin «/» responde con una redirección). Es la forma del sitemap, así que
 * canonical, hreflang y og:url apuntan a la dirección final y no a una que redirige.
 * Rutas con extensión (p. ej. /llms.txt) se dejan igual.
 */
export function pageUrl(path: string, site: URL | string): string {
  const u = new URL(path, site);
  if (!u.pathname.endsWith('/') && !/\.[a-z0-9]+$/i.test(u.pathname)) u.pathname += '/';
  return u.href;
}
