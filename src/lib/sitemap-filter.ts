/**
 * Páginas que no van al sitemap: las que llevan `noindex` (resultado del formulario de
 * contacto y 404). Listarlas manda señales contradictorias a los buscadores
 * (plan docs/plans/2026-12-12-mejoras-venta.md). Lo usa astro.config.mjs.
 */
const NOINDEX = /\/(contact\/(sent|error)|404)\/?$/;

export const inSitemap = (page: string): boolean => !NOINDEX.test(new URL(page, 'https://mrjalil.com').pathname);
