// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://personal.jalilsynth.workers.dev',
  trailingSlash: 'ignore',
  integrations: [
    mdx(),
    sitemap({
      i18n: { defaultLocale: 'en', locales: { en: 'en', es: 'es' } },
    }),
  ],
  i18n: {
    locales: ['en', 'es'],
    defaultLocale: 'en',
    routing: { prefixDefaultLocale: false },
  },
  // CSP con hashes de los scripts y estilos que Astro genera (sin unsafe-inline).
  // Las cabeceras que no caben en <meta> (frame-ancestors, etc.) van en public/_headers.
  security: { csp: true },
  markdown: { syntaxHighlight: false }, // Shiki usa estilos en línea incompatibles con la CSP; se decide en la fase de posts
  vite: { plugins: [tailwindcss()] },
});
