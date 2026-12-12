// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { inSitemap } from './src/lib/sitemap-filter.ts';

export default defineConfig({
  site: 'https://mrjalil.com',
  trailingSlash: 'ignore',
  // /muestras es el atajo en español. En producción el Worker responde 301 antes (worker/index.ts);
  // estas páginas con meta-refresh quedan de respaldo y para astro preview (e2e).
  redirects: { '/muestras': '/es/muestras', '/muestras/creditos': '/es/muestras/creditos', '/muestras/tierra-alta': '/es/muestras/tierra-alta' },
  integrations: [
    mdx(),
    sitemap({
      // Sin las páginas noindex (contacto enviado/error, 404): src/lib/sitemap-filter.ts.
      filter: inSitemap,
      // lastmod: fecha del build (cada deploy reconstruye todo el sitio).
      lastmod: new Date(),
      // hreflang del sitemap: las mismas etiquetas que <html lang> (src/i18n/bundle.ts).
      i18n: { defaultLocale: 'en', locales: { en: 'en', es: 'es', pt: 'pt-BR', fr: 'fr-FR', de: 'de-DE' } },
    }),
  ],
  i18n: {
    locales: ['en', 'es', 'pt', 'fr', 'de'],
    defaultLocale: 'en',
    routing: { prefixDefaultLocale: false },
  },
  // CSP con hashes de los scripts y estilos que Astro genera (sin unsafe-inline).
  // Las cabeceras que no caben en <meta> (frame-ancestors, etc.) van en public/_headers.
  // Cielo real (2026-12-10): el lector KTX2 (src/scene/ktx2.ts) compila el WASM de
  // Basis Universal en su worker ('wasm-unsafe-eval': solo WebAssembly, no eval de JS).
  // El worker se sirve desde el sitio: worker-src cae en script-src 'self'. Nada más se abre.
  security: {
    csp: {
      scriptDirective: { resources: ["'self'", "'wasm-unsafe-eval'"] },
    },
  },
  markdown: { syntaxHighlight: false }, // Shiki usa estilos en línea incompatibles con la CSP; se decide en la fase de posts
  vite: { plugins: [tailwindcss()] },
});
