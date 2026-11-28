import { ui, defaultLang, type Lang, type UIKey } from './ui';

export function useT(lang: Lang) {
  return <K extends UIKey>(key: K): (typeof ui)['en'][K] => (ui[lang] as (typeof ui)['en'])[key];
}

/** Ruta localizada: path sin prefijo de idioma, p. ej. '/about'. */
export function href(lang: Lang, path: string): string {
  const clean = path === '/' ? '' : path.replace(/\/$/, '');
  return lang === defaultLang ? clean || '/' : `/${lang}${clean}` || `/${lang}`;
}

/** Quita el prefijo de idioma de una ruta para obtener su equivalente. */
export function stripLang(pathname: string): string {
  const m = pathname.match(/^\/(es)(\/.*)?$/);
  return m ? m[2] || '/' : pathname;
}

export const other = (lang: Lang): Lang => (lang === 'en' ? 'es' : 'en');
