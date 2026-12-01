# Changelog de Personal

- 2026-11-25 · scaffold · Sitio creado desde la plantilla de desarrollo_web.
- 2026-11-26 · diseño · Dirección de arte UNSC, spec de botones 3D y hero de asteroides (`docs/design/2026-11-26-direccion-unsc.md`); propuestas de `disenador`, `motion` y `qa` actualizadas.
- 2026-11-26 · diseño · Spec de cielo con sucesos por rareza, cráteres e iluminación de botones añadida a la dirección UNSC; propuesta de `motion` actualizada.
- 2026-11-26 · diseño · Spec del sistema solar de fondo (reloj 1 día = 1 min, paletas por planeta, cinturón fijado + plano de interacción); propuesta de `motion` actualizada.
- 2026-11-26 · fase 0 · Sitio base en Astro 7 (en/es, tokens UNSC, Inicio/Sobre mí/Proyectos/Ahora/Contacto/404), botón 3D con luz de cursor, póster del hero calculado en el build, CSP con hashes, CI. Fichas en `docs/features/2026-11-26-*`.
- 2026-11-27 · diseño · Botones de nave con linterna: spec en la dirección UNSC y propuesta de `motion` actualizada.
- 2026-11-28 · repo · Commit de la fase 0 en la rama `fase-0`; `.astro/` ignorado y `.gitattributes` con `eol=lf`. Plan de la fase 1 propuesto (`docs/plans/2026-11-28-fase-1.md`).
- 2026-11-28 · contenido · Enlace de LinkedIn en pie y Contacto (`src/lib/site.ts`); plan de la fase 1 aprobado.
- 2026-11-28 · contenido · Enlace del canal Jaltus en pie y Contacto.
- 2026-11-28 · fase 1e · Física del hero en `src/lib/sim.ts` con pruebas de Vitest (conservación de energía y momento angular, determinismo); `npm test` en CI. Ficha `docs/features/2026-11-28-sim-hero.md`.
- 2026-11-28 · fase 1a · Hero en three.js r187 sobre el póster (chunk perezoso 138.9 KB gz), reloj 1 día = 10 s, sucesos del cielo, HUD en vivo; Playwright + axe en CI; arreglo de nombre accesible del selector de idioma. Ficha `docs/features/2026-11-28-hero-3d.md`.
- 2026-11-28 · fase 1c · Formulario de contacto: Worker `/api/contact` + Turnstile + Resend, sin JS y con JS, CSP de Turnstile solo en Contacto, límite de tasa; Button3D como `<button>`. Ficha `docs/features/2026-11-28-contacto.md`.
- 2026-11-28 · fase 1a · Rarezas reales de los sucesos del cielo confirmadas con fuentes y mostradas en el HUD (satélites y supernova corregidos).
- 2026-11-28 · contacto · Llave de Resend desde Cloudflare Secrets Store (binding `secrets_store_secrets`) en vez de `wrangler secret`.
- 2026-11-28 · contacto · Clave pública real de Turnstile en el build de producción (dev sigue con la de prueba).
- 2026-11-29 · hero · Sol animado (granulación que hierve, limbo oscuro, manchas que giran, llamaradas y halo opaco que tapa lo que pasa detrás), luz cálida del Sol y sombreado de 3 tonos (día, terminador, noche) en planetas y rocas; rocas iluminadas de lado. Tokens nuevos: `--scene-sun-core`, `--scene-corona`, `--scene-sun-light`.
- 2026-11-30 · hero · Encuadre de Júpiter: la cámara gira sobre el cinturón; tope 90 % de la elongación visible y un radio de margen con la placa, al cargar y al redimensionar (escena y póster); fase física. Ficha `docs/features/2026-11-30-encuadre-jupiter.md`.
- 2026-11-30 · hero · Placa del hero como panel de vidrio (`--surface-glass` 86 % + `backdrop-filter: blur(10px)`), respaldo opaco sin soporte o con `prefers-reduced-transparency`; AA con el Sol detrás. Ficha `docs/features/2026-11-30-placa-vidrio.md`.
