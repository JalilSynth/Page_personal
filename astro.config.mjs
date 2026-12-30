// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { inSitemap } from './src/lib/sitemap-filter.ts';

/**
 * El visor de Inmuebles dinámicos (src/scene/inmuebles-visor.ts) importa de 'three/src/Three.js' y usa
 * addons (GLTFLoader, PointerLockControls, OrbitControls, RoomEnvironment) que importan 'three'. Solo para
 * esos addons, 'three' se resuelve a la misma copia de src/ para no meter dos three.js en el chunk.
 * Ningún otro módulo del sitio usa estos addons; KTX2Loader y el resto siguen con 'three'.
 */
const INMUEBLES_ADDONS = /three[\\/]examples[\\/]jsm[\\/](loaders[\\/]GLTFLoader|controls[\\/](PointerLock|Orbit)Controls|environments[\\/]RoomEnvironment|utils[\\/]BufferGeometryUtils)\.js(\?|$)/;
/** @type {import('vite').Plugin} */
const inmueblesThree = {
  name: 'inmuebles-three',
  enforce: 'pre',
  resolveId(id, importer) {
    if (id !== 'three' || !importer || !INMUEBLES_ADDONS.test(importer)) return null;
    return this.resolve('three/src/Three.js', importer, { skipSelf: true });
  },
};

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
      i18n: { defaultLocale: 'en', locales: { en: 'en', es: 'es', pt: 'pt-BR', fr: 'fr-FR', de: 'de-DE', zh: 'zh-CN', ja: 'ja-JP', ar: 'ar', hi: 'hi-IN', id: 'id-ID', ru: 'ru-RU' } },
    }),
  ],
  i18n: {
    locales: ['en', 'es', 'pt', 'fr', 'de', 'zh', 'ja', 'ar', 'hi', 'id', 'ru'],
    defaultLocale: 'en',
    routing: { prefixDefaultLocale: false },
  },
  // CSP con hashes de los scripts y estilos que Astro genera (sin unsafe-inline).
  // Las cabeceras que no caben en <meta> (frame-ancestors, etc.) van en public/_headers.
  // Cielo real (2026-12-10): el lector KTX2 (src/scene/ktx2.ts) compila el WASM de
  // Basis Universal en su worker ('wasm-unsafe-eval': solo WebAssembly, no eval de JS).
  // El worker se sirve desde el sitio: worker-src cae en script-src 'self'.
  // Cloudflare Web Analytics (2026-12-12): Cloudflare inyecta su beacon en el borde; se permite solo ese origen.
  // Sin cookies ni datos personales; manda a cloudflareinsights.com o a /cdn-cgi/rum del propio sitio.
  // default-src 'self' (2026-12-29): si algún día se cuela un script, no puede mandar datos a otro dominio.
  // challenges.cloudflare.com es Turnstile. blob: y data: son de three.js (texturas de los GLB) y de las imágenes de Inkeleon. frame-src lo pone
  // cada página que incrusta algo (insertDirective); aquí no, porque una directiva repetida se ignora.
  security: {
    csp: {
      directives: [
        "default-src 'self'",
        "connect-src 'self' blob: data: https://cloudflareinsights.com https://challenges.cloudflare.com",
        "img-src 'self' blob: data:",
        "font-src 'self' data:",
        "media-src 'self' blob:",
        "worker-src 'self' blob:",
      ],
      scriptDirective: { resources: ["'self'", "'wasm-unsafe-eval'", 'https://static.cloudflareinsights.com'] },
    },
  },
  markdown: { syntaxHighlight: false }, // Shiki usa estilos en línea incompatibles con la CSP; se decide en la fase de posts
  vite: { plugins: [tailwindcss(), inmueblesThree] },
});
