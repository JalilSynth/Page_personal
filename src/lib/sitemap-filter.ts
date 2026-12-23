/**
 * Páginas que no van al sitemap: las que llevan `noindex` (resultado del formulario de
 * contacto, 404 y el marco de Inkeleon). Listarlas manda señales contradictorias a los buscadores
 * (plan docs/plans/2026-12-12-mejoras-venta.md). Lo usa astro.config.mjs.
 */
const NOINDEX = /\/(contact\/(sent|error)|404|demos\/inkeleon\/app)\/?$/;

export const inSitemap = (page: string): boolean => !NOINDEX.test(new URL(page, 'https://mrjalil.com').pathname);
