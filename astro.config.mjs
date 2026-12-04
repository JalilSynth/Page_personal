// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://personal.jalilsynth.workers.dev',
  trailingSlash: 'ignore',
  // /muestras es el atajo en español. En producción el Worker responde 301 antes (worker/index.ts);
  // estas páginas con meta-refresh quedan de respaldo y para astro preview (e2e).
  redirects: { '/muestras': '/es/muestras', '/muestras/creditos': '/es/muestras/creditos', '/muestras/tierra-alta': '/es/muestras/tierra-alta' },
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
