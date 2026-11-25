# Contexto: página web personal de Jalil

> **Instrucción para Claude, lo primero al terminar de leer este archivo:**
> no programes todavía. Lee `CUENTAS_Y_ACCESOS.md`, hazle a Jalil las preguntas de «Decisiones pendientes» (máximo 4 a la vez, con opciones) y después pide al agente `arquitecto` el design doc y el plan de la fase 0. Nada se construye sin plan aprobado.

Jalil Muñoz Robles: físico (UAEMex, Facultad de Ciencias) y científico de datos, en Toluca, México. Busca trabajo de ciencia de datos / ML. Háblale en español mexicano, directo y sin relleno; muchas veces escribe desde el celular. Quiere rapidez, herramientas gratuitas y automatización, y le molesta la mala planeación.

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
| Animación | GSAP y canvas | Mismo presupuesto: 60 fps en móvil, ≤ 150 KB gz |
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
3. **Identidad visual propia**, distinta de Ciencia que Fluye; se reutilizan componentes (carrusel, posts, Pagefind) pero no el look.
4. **Contacto con formulario** (Cloudflare Worker + Turnstile; correo personal oculto) y **CV descargable en PDF** (uno por idioma disponible; al inicio en/es).

## Decisiones pendientes

- Nombre del sitio y del repo; dominio (¿propio o `*.workers.dev`?).
- Qué proyectos se muestran y en qué orden; enlaces exactos (URL del canal Jaltus, LinkedIn).
- Primeros juegos (máximo 2 para la versión 1).
- Categorías de las publicaciones y cuáles tipos de post se quedan.

## Estado

- 2026-11-23: carpeta creada con este contexto y las referencias de Ciencia que Fluye. Nada construido.
- 2026-11-25: movida a `Documents\PAGINAS\PAGINA_personal`; plantilla de desarrollo_web montada (agentes base, hooks de documentación, biblioteca de features).
