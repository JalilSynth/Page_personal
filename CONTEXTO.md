# Contexto: página web personal de Jalil

> **Instrucción para Claude, lo primero al terminar de leer este archivo:**
> no programes todavía. Lee `CUENTAS_Y_ACCESOS.md`, hazle a Jalil las preguntas de «Decisiones pendientes» (máximo 4 a la vez, con opciones) y después pide al agente `arquitecto` el design doc y el plan de la fase 0. Nada se construye sin plan aprobado.

Jalil Muñoz Robles: físico (UAEMex, materias concluidas, título pendiente) e ingeniero de IA, en Ciudad de México. Enfoque desde 2026-12-24: seguridad post-cuántica y Quantum Machine Learning, con la ingeniería de IA y los datos como respaldo (ver «Cómo se presenta»). Estudia el Máster en IA Aplicada y Optimización de Procesos Productivos (Visual Business School, título de UTAMED); terminó el Diplomado en ML de la UAEMex (2026). Háblale en español mexicano, directo y sin relleno; muchas veces escribe desde el celular. Quiere rapidez, herramientas gratuitas y automatización, y le molesta la mala planeación.

## Cómo se presenta (2026-12-24)

- **Nombre:** siempre «Jalil Muñoz Robles», completo, en titular, encabezado y títulos (Jalil, 2026-12-25).
- **Titular:** «Físico e ingeniero de IA | Quantum Machine Learning y seguridad post-cuántica» / «Physicist & AI Engineer | Quantum Machine Learning & Post-Quantum Security».
- **Orden del inicio:** titular y bio, Quantum + AI, ingeniería de IA, ciencia de datos y riesgo.
- **Quantum + AI** (`/quantum-ai`): primero seguridad post-cuántica, luego QML. Para sumar un proyecto: `docs/features/2026-12-24-quantum-ai.md`.
- **Tono:** directo, con una cifra o un enlace detrás de cada afirmación; las cifras salen del README de cada repo. Sin «experto», «pionero», «revolucionario» ni «apasionado».
- **Cómo nombrarlo:** «físico» / «Physicist» a secas, sin calificarlo (Jalil, 2026-12-24).
- **No decir:** que tiene el título de Física; años de experiencia, ni en cuántica ni en Python (Jalil, 2026-12-27: la bio cuenta lo que hace); ventaja cuántica; experiencia en hardware cuántico (todo corre en simuladores).

## Para qué es el sitio

1. **Portafolio para empleo**: que un reclutador vea en un minuto quién es, qué sabe hacer y proyectos que corren de verdad.
2. **Su espacio propio**: publicaciones, sus proyectos de divulgación y de contenido, y juegos.
3. **Laboratorio de aprendizaje**: el mismo método de agentes que Ciencia que Fluye, ahora en un proyecto suyo.

## Secciones (propuesta inicial)

| Sección | Contenido |
|---|---|
| Inicio | Presentación corta, carrusel de destacados, lo más reciente, enlaces principales |
| Sobre mí | Formación, experiencia (AML / riesgo financiero, Snowflake, PySpark, Azure ML), idiomas (español, inglés C1, alemán B1), CV descargable |
| Proyectos | Tarjetas con problema, stack, resultado y enlaces a repo y demo |
| **Quantum + AI** | Seguridad post-cuántica y QML: pregunta, cifra, límites, gráfica y repo por proyecto |
| **Actividades** | `/activities`: actividades en código de los reels educativos (`jalilsynth-lab`). Receta: `docs/features/2026-12-25-actividades.md` |
| **GridForecast** | Sección propia (ver abajo) |
| Publicaciones | El sistema de posts de Ciencia que Fluye, adaptado (ver abajo) |
| Juegos | Minijuegos en el navegador (ver abajo) |
| Enlaces | Jaltus (YouTube), GitHub, LinkedIn y los que Jalil decida |
| Contacto | Correo personal (nunca el institucional) |

### Proyectos que ya existen (confirmar cuáles se muestran)

- **GridForecast** — `github.com/GridForecast/GridForecast` (público). Plataforma de pronóstico probabilístico de demanda eléctrica y generación renovable: ingesta en vivo de ENTSO-E, intervalos calibrados (conformal prediction), backtesting, monitoreo de drift, reentrenamiento automático, dashboard y capa de reportes con LLM. Equipo de 3; Jalil lleva Data & Infra y Modelado y es dueño del presupuesto. Kanban con sprints de 2 semanas en GitHub. Fuente: `README.md` y `CHARTER.md` del repo.
- **Sentinel-X** — `github.com/JalilSynth/sentinel-fraud-detection`. Detector de fraude con Random Forest y app en Streamlit. No tiene README todavía.
- **Captación de agua atmosférica con PINN** (Beca Semillero UAEMex 2026) — `github.com/JalilSynth/captacion-agua-atmosferica-pinn` y el video «De la capilaridad a la inferencia» (`youtu.be/Xv43rGTReNI`).
- **Ciencia que Fluye** — sitio de los laboratorios de la Facultad de Ciencias, hecho con agentes de IA (repo privado; enlazar al sitio, no al código).
- **Diplomado de ML (UAEMex)** — `github.com/JalilSynth/diplomado-machine-learning-uaemex`.
- **Jaltus** — canal de YouTube de GTA 6 con pipeline automatizado de clips (repo privado; enlazar al canal).

- **Sentinel** (`sentinel-fraud-detection`), **Lever** (`lever-causal-agent`) y **Footnote** (`footnote-financial-rag`): los tres casos de estudio con cifra contra baseline en Proyectos (2026-12-13).
- **Servidores MCP** (filtro propio): sentinel-mcp (dentro del repo de Sentinel), Brave Connector y MCP de productividad (`sistema-productividad`, privado: sin enlace).
- **Redline** (`redline-ple-harness`, harness de agentes para PLE, sin puntajes aún), **Brave Connector** (`brave-connector-mcp`), **Quantum Canary** (v0.1, en Quantum + AI) e **Inmuebles dinámicos** (demo 3D en producción).
- **Inkeleon** (`inkeleon`): editor para equipos pequeños; corre completo dentro del sitio en `/demos/inkeleon` (2026-12-23). También **sismo-forecast-mx** y **pausas-activas**, con tarjeta.
- CV en PDF en los 11 idiomas en `public/cv/` (sin teléfono ni correo; fuente desde 2026-12-28: `cv/fuente/cv_*.html` en los archivos del canal principal de Claude, con `generar.py`; faltan lecturas de nativos en zh, ja, ar, hi, id y ru).

### GridForecast

Sección dedicada, no solo una tarjeta: qué problema resuelve, arquitectura, el pronóstico con su intervalo de incertidumbre, métricas de calibración y el rol de Jalil. Cuando GridForecast tenga dashboard público, se enlaza o se incrusta; mientras tanto, gráficas estáticas generadas desde el repo.
- Los nombres de los compañeros (Eliseo, David) solo con su permiso; mientras tanto, «equipo de 3».
- Datos de ENTSO-E: revisar sus términos de uso antes de mostrar datos o gráficas en el sitio.

### Publicaciones y carrusel (reutilizar de Ciencia que Fluye)

Base: `referencias/ciencia-que-fluye/posts.md` (spec aprobada; su §12 prevalece) y `referencias/ciencia-que-fluye/plan-fase-1d-posts.md`. Se conserva:
- Colección MDX `posts` con esquema Zod y unión discriminada por `tipo` (`noticia`, `video`, `evento`, `convocatoria`, `aviso`; quitar los que no sirvan).
- **Carrusel de destacados**: máximo 6, `destacado: { orden, hasta? }`, avance cada ~6 s, botón de pausa, pausa al pasar el cursor o enfocar, flechas y puntos con teclado, deslizar en móvil, sin avance automático con `prefers-reduced-motion` (WCAG 2.2.2).
- Paginación estática, búsqueda con **Pagefind**, filtros, posts fijados.
- Videos solo de YouTube, con miniatura descargada en el build (sin `i.ytimg.com` en la CSP) y subtítulos revisados.
- Autor obligatorio (aquí siempre Jalil).

Se cambia: no hay laboratorios. El campo `lab` se vuelve `categoria` (por ejemplo `ciencia-de-datos`, `fisica`, `divulgacion`, `jaltus`, `personal`; a definir). Reacciones y comentarios quedan para después y, si se hacen, con algo gratuito sin servidor propio.

### Juegos

Minijuegos en el navegador, sin servidor, como islas que solo cargan al abrir la página del juego. Ideas: física (gotas, péndulo caótico, partículas brownianas), datos (adivina la tendencia del pronóstico), algo de GTA para Jaltus.
- Respetan `prefers-reduced-motion`, se pausan fuera de pantalla y funcionan con teclado y táctil.
- Nada de recursos de terceros (sprites, música, personajes) sin licencia libre. Nada de marcas o personajes de Rockstar.
- Récords solo en el navegador del jugador al principio; una tabla compartida queda para después.

## Metodología (la misma de Ciencia que Fluye)

- **Agentes en `.claude/agents/`**, divididos en constructores dueños de carpetas (`frontend`, `motion`, `devops`, `disenador`) y verificadores de solo lectura (`arquitecto`, `qa`, `seguridad`, `diagnostico`). Referencias en `referencias/ciencia-que-fluye/agentes/` y el flujo en `referencias/ciencia-que-fluye/agentes.md` y `CLAUDE.md`.
- Para esta web **no hacen falta** `backend` ni `ia` al inicio: es un sitio estático. Ajustar los prompts (rutas, stack, presupuesto) en lugar de copiarlos tal cual.
- Flujo: plan en `docs/plans/` → Jalil aprueba → constructor implementa → `qa` y, si aplica, `seguridad` → Jalil hace merge. Un feature por rama y por PR; nadie hace push a `main`.
- **Operador por Telegram**: el bot generalista `dev` (@jalil_dev_bot) con `dev personal` (decisión 2026-11-25: no se crea bot propio). En terminal: `pagina personal`. Coordinación en `ops\COORDINACION.md` si hace falta.
- Criterios de aceptación heredados: accesibilidad AA, Lighthouse ≥ 90 en móvil, `prefers-reduced-motion`, CSP estricta, sin secretos en el repo, CI con lint, pruebas, e2e, auditoría de dependencias y gitleaks.

## Stack propuesto (todo gratuito)

| Pieza | Propuesta | Nota |
|---|---|---|
| Framework | Astro (estático, islas), TypeScript estricto, Tailwind 4, MDX | El mismo de Ciencia que Fluye |
| Animación | CSS y GSAP para la interfaz; **three.js (solo núcleo, WebGL2)** para el hero y los juegos | JS inicial ≤ 60 KB gz. three.js va en un chunk aparte (≤ 150 KB gz; era 140, Jalil lo subió el 2026-12-10) que se carga después del primer render y solo si hace falta. 60 fps en móvil |
| Búsqueda | Pagefind | Índice estático, sin servidor |
| Hosting | Cloudflare Workers con Static Assets (recomendado; Cloudflare ya sugiere Workers en lugar de Pages para proyectos nuevos) | Gratis, sin tarjeta, admite `_headers` para la CSP; la misma cuenta y plataforma que Ciencia que Fluye. GitHub Pages solo si el repo es público y se acepta no tener cabeceras propias |
| Dominio | Subdominio gratuito al inicio (`*.github.io` o `*.pages.dev`) | Dominio propio después, si Jalil quiere pagarlo |
| CI/CD | GitHub Actions | Gratis en repos públicos; con límite de minutos en privados |
| Analítica | Ninguna al inicio, o una gratuita sin cookies | Si se agrega, aviso de privacidad |

**No usar Azure** por ahora (ver `CUENTAS_Y_ACCESOS.md`). Nada que cobre por estar encendido.

## Decisiones tomadas (2026-11-25)

1. **Repo público** en GitHub (JalilSynth): el sitio y su código son portafolio y promoción; Actions gratis sin límite. Implica: cero secretos en el repo (gitleaks en CI), nada privado en `referencias/` que se suba (ver `.gitignore`).
2. **Idiomas: inglés por defecto + español, portugués, francés y alemán.** i18n nativo de Astro con rutas `/es/`, `/pt/`, `/fr/`, `/de/` y `hreflang`. Para que no se vuelva inmantenible:
   - Interfaz y páginas fijas (Inicio, Sobre mí, Proyectos, Contacto) en los 5 idiomas.
   - Publicaciones en inglés (y español cuando aplique); en los demás idiomas se muestra el original con aviso, sin traducción forzada.
   - Lanzamiento por fases: v1 en/es (Jalil revisa ambos), luego de (Jalil B1 revisa), al final pt/fr (traducción asistida, marcar «machine-assisted» hasta revisión).
   - 2026-12-27: Jalil pidió seis idiomas más, mandarín (`/zh/`), japonés (`/ja/`), árabe estándar (`/ar/`, de derecha a izquierda), hindi (`/hi/`), indonesio (`/id/`) y ruso (`/ru/`): 11 en total. Falta revisión nativa. Ficha `docs/features/2026-12-27-seis-idiomas.md`.
3. **Identidad visual propia**, distinta de Ciencia que Fluye; se reutilizan componentes (carrusel, posts, Pagefind) pero no el look.
4. **Contacto con formulario** (Cloudflare Worker + Turnstile; correo personal oculto) y **CV descargable en PDF** (uno por idioma disponible; al inicio en/es).

## Decisiones tomadas (2026-11-26)

1. **Dirección de arte: UNSC** (consola táctica: azul frío, cian y oro). Detalle, paleta y reglas en `docs/design/2026-11-26-direccion-unsc.md`. «UNSC» es nombre interno; no aparece en el sitio ni se usan recursos de ninguna obra.
2. **Botones 3D** con canto, inclinación hacia el cursor y hundimiento al presionar (spec en el mismo documento).
3. **Hero con asteroides** que el cursor atrae con gravedad newtoniana y que giran como cuerpos rígidos libres; pocos cuerpos, estado inicial aleatorio con semilla fija. Viable y comprobado en prototipo (conserva energía y momento angular).
4. **three.js r187, solo núcleo, WebGLRenderer** (sin WebGPU ni addons), como chunk perezoso detrás de un póster estático. Sin `<ClientRouter />`: transiciones con View Transitions nativas, porque la CSP integrada de Astro 6 no lo admite.
5. **Cielo estrellado fijo** detrás de los asteroides, con centelleo, estrellas variables y sucesos raros (meteoro, satélite, bólido, cometa, nova, supernova) cuya frecuencia sigue el orden de su rareza real; asteroides con cráteres; botones que reciben la luz del cursor.
6. **Sistema solar de fondo**, visto desde dentro del cinturón de asteroides: 1 día terrestre = 1 min, períodos reales de órbita y giro, un solo plano, sentido horario, una paleta por planeta, planetas exteriores visibles solo al otro lado del Sol. El cinturón lejano es animación fijada y solo las rocas de primer plano tienen física y sienten el cursor.
7. **Herramienta de paletas**: `Documents\paleta-studio` (ver paletas sobre diseños, extraer la paleta de cualquier URL, exportar tokens). Los bocetos nuevos se prueban ahí antes de pasar a tokens.

## Decisiones tomadas (2026-11-26, sesión de construcción)

1. Fase 0 = base + hero estático; el sistema solar en three.js pasa a la fase 1.
2. Reloj del sistema solar: **1 día terrestre = 10 s**.
3. **Solo modo oscuro** y **sin sonido** en la v1.
4. Las propuestas de agentes siguen sin activar; la fase 0 se construyó en la sesión principal.

## Decisiones tomadas (2026-11-30)

1. **Plan de servicios aprobado** (`docs/plans/2026-11-29-servicios.md`): servicios en `/services` dentro del mismo sitio; primera ola Datos e IA + Web; precios públicos «desde» + IVA con toggle MXN/USD. Contenido y Crecimiento se construyen como borrador.
2. **Planetas: física real y se acepta ~5 % de sombra.** Se gira el encuadre (longitud de la cámara) para poner a Júpiter lo más lejos del Sol que quepa en cuadro: con FOV 38° da ~26–28° de fase en escritorio y ~0 en móvil. FOV y composición no cambian. Se quita de la spec la regla «exteriores solo al otro lado del Sol».

3. **Presentación**: bajo el nombre va «I make AI and data work in the real world.» / «Hago que la IA y los datos funcionen en el mundo real.» en lugar del eyebrow de títulos. Los títulos de puesto van en meta, SEO, Sobre mí y en cada CV, adaptados a cada vacante. Sin encasillarse solo en data science (perfil applied AI / forward deployed).

## Decisiones tomadas (2026-12-01)

1. **Halo del Sol aceptado** con límites: la regla «sin bloom» pasa a «sin bloom, excepto el halo del Sol». Radio corto, nunca sobre la placa ni el texto, AA intacto, estático con reduced-motion y reducido en móvil. Detalle en `docs/design/2026-11-26-direccion-unsc.md` («Halo del Sol»).

## Decisiones tomadas (2026-12-13)

1. **Tierra Alta con modelos 3D**: Jalil pidió modelar en Blender cada pieza de la muestra de alfarería y que se pueda girar, acercar y alejar. Las 12 piezas (cerámica, cestería y textiles) salen de `tools/blender/tierra-alta.py` (Blender 5.3, reproducible; telas con simulación) y se ven en un visor propio en cada ficha. Antes de publicar pidió tener todo el catálogo modelado. Ficha `docs/features/2026-12-13-tierra-alta-modelos-3d.md`.

## Decisiones pendientes

- Fusionar la rama `hero-sol` (Sol animado) a `main` y desplegar, después de que Jalil la vea en `npm run dev`.
- Nombre definitivo del sitio (el Worker se llama `personal`; el repo, `Page_personal`) y dominio propio: **mrjalil.com** desde 2026-12-04.
- 1b (caso GridForecast) cuando GridForecast esté listo; 1d (CV en/es) pospuesta.
- Primeros juegos (máximo 2 para la v1); categorías y tipos de post de las publicaciones.
- Parámetros finos de la simulación (μ, número de cuerpos, tope de rapidez).
- Enlace público de Ciencia que Fluye (cuando termine su migración a Cloudflare).

## Operación (cómo se trabaja este repo)

- **Repo**: `github.com/JalilSynth/Page_personal` (público). Rama principal `main`; un feature por rama.
- **Sitio en línea**: https://mrjalil.com (Worker `personal`, Custom Domains `mrjalil.com` y `www.mrjalil.com`; www y `personal.jalilsynth.workers.dev` redirigen con 301, o 308 si no es GET/HEAD; Cloudflare Workers + Static Assets). Deploy: **push a `main` = deploy** (job `deploy` de GitHub Actions con `cloudflare/wrangler-action`, solo si pasan las pruebas; desde 2026-12-01). Sin Workers Builds.
- **Bot de Telegram**: @jalil_dev_bot. Se abre en una pestaña nueva de PowerShell/Warp con `dev personal` (función del perfil en OneDrive; fija `TELEGRAM_STATE_DIR` a `~\.claude\channels\telegram-dev` y su token). `pagina personal` abre sin Telegram. Si contesta el bot de Jaltus, la sesión se abrió sin `dev`: cerrar con `/exit` y abrir con `dev personal` en pestaña nueva. Nunca `/telegram:configure` ni `/telegram:access`.
- **Permisos del bot**: desde el 2026-11-28 (commit `fb5ff2e`) puede hacer `git push` y `wrangler deploy` **solo con confirmación explícita de Jalil en el chat**. Desde 2026-12-01 un push a `main` ya despliega: pedir confirmación antes de empujar a `main`.
- **Secretos** (nunca en el repo, que es público; nunca en Telegram):
  - `RESEND_API_KEY`: Cloudflare Secrets Store (store `6e376bf3a1884dd2b641a2896d76bca0`, scope Workers), permiso *Sending access* en Resend. Binding `secrets_store_secrets` en `wrangler.jsonc`.
  - `TURNSTILE_SECRET` y `CONTACT_TO`: secretos del Worker (`npx wrangler secret put …`). `CONTACT_TO` = correo personal de la cuenta de Resend (sin dominio propio, Resend solo entrega ahí; nunca el institucional).
  - Site key de Turnstile: pública, en el build. El widget tiene `mrjalil.com` y `www.mrjalil.com`; el Worker acepta tokens de esos dos y del workers.dev (`TURNSTILE_HOSTNAMES` en `src/lib/contact.ts`). Remitente: `contacto@mrjalil.com` (dominio verificado en Resend).
- **Agentes desde chat (claude.ai)**: la sesión con acceso a esta carpeta no puede borrar archivos ni hacer operaciones de git que borren (locks); trabaja en una copia en la VM y copia con `cp`, y deja commits al bot o a Jalil. `ops/_preview_dist.tgz` es un build de prueba de esa sesión: se puede borrar.

## Estado

- 2026-11-23: carpeta creada con este contexto y las referencias de Ciencia que Fluye. Nada construido.
- 2026-11-25: movida a `Documents\PAGINAS\PAGINA_personal`; plantilla de desarrollo_web montada (agentes base, hooks de documentación, biblioteca de features).
- 2026-11-26: dirección UNSC elegida; prototipo de botones 3D y asteroides en Paleta Studio; contexto y propuestas de agentes (`disenador`, `motion`, `qa`) actualizados. Falta que Jalil apruebe las propuestas.
- 2026-11-26 (cierre): diseño aprobado por Jalil («todo luce increíble»); siguiente paso, construir. Para el próximo chat:
  1. Leer `docs/design/2026-11-26-direccion-unsc.md` (fuente de verdad del look, el hero y la física) y abrir `Documents\paleta-studio\dist\index.html`, diseño «Inicio UNSC», como referencia de comportamiento.
  2. Aprobar o ajustar las propuestas de agentes en `.agent-proposals/` antes de construir (siguen sin activar).
  3. Pendiente de Jalil: reloj del sistema solar (1 día = 1 min deja las órbitas casi quietas; alternativa 1 día = 1 s), modo claro sí/no, sonido, y crear el repo vacío `JalilSynth/paleta-studio` para subir la herramienta (4 commits locales).
  4. Los cambios de hoy en este repo no tienen commit (`CONTEXTO.md`, `docs/CHANGELOG.md`, `docs/design/`, `.agent-proposals/`).
- 2026-11-26 (construcción): **fase 0 construida** en Astro 7 (no 6): en/es, tokens UNSC, botón 3D con luz, póster del hero calculado en el build, 6 páginas por idioma + 404, CSP con hashes, `_headers`, CI. `npm run build`: 0 errores, 0 warnings, 11 páginas. Fichas en `docs/features/`. Pendiente:
  1. Jalil: `npm install` en Windows y `npm run dev` para revisarlo; luego commit en una rama `fase-0` y crear el repo público.
  2. `dist/` tiene CSS viejos sobrantes (la carpeta no permite borrar desde el agente); se limpian solos con el siguiente build en Windows.
  3. Siguiente: fase 1 (hero three.js sobre el póster, caso GridForecast, formulario con Turnstile, CV en/es).
- 2026-11-27: botones rediseñados como piezas de nave NASA-punk con linterna (el cursor los ilumina y los despierta). Spec en «Botones de nave» del documento de dirección; propuesta de `motion` actualizada. El historial de git local de `paleta-studio` se rehízo en un solo commit.
- 2026-11-28 (bot): build en Windows OK (0 errores, 0 warnings, 11 páginas); fase 0 con commit `3e4da9e` en la rama `fase-0` (sin push: falta crear el repo remoto). Plan de la fase 1 en `docs/plans/2026-11-28-fase-1.md`, estado propuesto; esperando respuesta de Jalil a sus 4 preguntas.
- 2026-11-28 (bot, 2): LinkedIn y Jaltus en `site.ts` (rama `fase-0`, `3527d07`). 1e hecha en rama `fase-1e` (`1346154`): `src/lib/sim.ts` + 8 pruebas Vitest en verde. Push pendiente: lo corre Jalil (`git push -u origin fase-0` y `fase-1e`). Siguiente: 1a hero three.js.
- 2026-11-28 (bot, 3): 1a construida en rama `fase-1a` (hero three.js, HUD en vivo, e2e + axe). Falta medir 60 fps y Lighthouse en un teléfono real; chunk a 1 KB del presupuesto.
- 2026-11-28 (bot, 4): 1c construida en rama `fase-1c` (sobre `fase-1a`). Falta que Jalil cree Resend y Turnstile, ponga los 3 secretos y despliegue; el Worker real no se probó con wrangler dev.
- 2026-11-28 (deploy): repo `JalilSynth/Page_personal` creado; `main` con todo hasta `5f09cd3` (gitleaks sin fugas en 13 commits). Secretos puestos (Resend en Secrets Store; `TURNSTILE_SECRET` y `CONTACT_TO` en el Worker). **Sitio en línea** en https://personal.jalilsynth.workers.dev (versión `115e5dbf`). Falta: confirmar hostname de Turnstile y que el bot pruebe el formulario de punta a punta.
- 2026-11-29: Sol rediseñado (granulación animada, limbo, manchas que giran, llamaradas y halo opaco), luz cálida del Sol y sombreado de 3 tonos en planetas y rocas. Commit `e0ba4f1` en la rama **`hero-sol`**, sin fusionar ni desplegar. Tokens nuevos `--scene-sun-core`, `--scene-corona`, `--scene-sun-light`. El halo rompe la regla «sin bloom ni brillo» de la spec UNSC (es toon por bandas, sin posproceso): actualizar la spec si Jalil lo aprueba. Pendiente la decisión sobre la iluminación de los planetas (ver «Decisiones pendientes»).
- 2026-11-29 (chat): catálogo `Documents\HERRAMIENTAS_gratuitas` creado (Anatomy y 5 skills de diseño clonados, con licencias); puntero en `CLAUDE.md`. Plan de servicios propuesto en `docs/plans/2026-11-29-servicios.md`. Sin código tocado.
- 2026-12-13 (proyecto): osito de Academia Polar rehecho según la referencia de Jalil (oso chibi saludando): oso polar original de pie, sin ropa, modelo por código, contorno oscuro y saludo natural. PR #5, sin desplegar.
- 2026-12-23 (proyecto): Inkeleon incorporado como demo en el navegador y 3 tarjetas nuevas en Proyectos. Plan `docs/plans/2026-12-23-inkeleon-en-el-sitio.md`, ficha `docs/features/2026-12-23-inkeleon-demo.md`. Se publica al fusionar el PR.
- 2026-12-29 (proyecto): auditoría de seguridad; reporte en `docs/security/2026-12-29-auditoria.md`. La CSP ahora parte de `default-src 'self'`: todo recurso de otro dominio se agrega en `astro.config.mjs`.
