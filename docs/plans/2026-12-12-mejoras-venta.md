# Plan: que el sitio venda mejor a Jalil (empleo en datos, ML e IA, y servicios web)

- Fecha: 2026-12-12 · Rama propuesta: `mejoras-venta`
- Origen: encargo de auditoría (reclutador técnico, SEO de nombre propio, rendimiento, accesibilidad, i18n y embudo de servicios).
<<<<<<< main
- Estado: auditoría hecha; 4 puntos construidos en la copia de trabajo (sin git ni deploy). El resto espera a Jalil.
=======
- Estado: auditoría hecha; puntos 1–4 (ronda 1) y 13 y 15 (ronda 2) construidos en la copia de trabajo (sin git ni deploy). El 12 se prototipó y **no se entrega** (ver §9). El resto espera a Jalil.
>>>>>>> mejoras-venta
- Capturas: `referencias/capturas/mejoras-venta/` (sitio en vivo `home-*` y build local `despues-home-*`, a 390 y 1280 px, en/es).
- Regla de todo el plan: no se inventan datos, métricas, logros ni testimonios. Lo que no está en el repo se pregunta.

## 1. Auditoría de reclutador técnico

### Lo que se ve en los primeros 5 segundos (sitio en vivo, 2026-12-12)

| | Móvil (390 × 844) | Escritorio (1280 × 800) |
|---|---|---|
| Visible | Encabezado con 4 de los 7 enlaces del menú (Contacto queda fuera, hay que deslizar el menú), el Sol en 3D, el nombre, el lema y el párrafo | Nombre, lema, párrafo, botones «Ver proyectos» y «Contacto», escena 3D y la barra HUD del cielo |
| Botones | **Abajo del pliegue**: empiezan a 865 px y terminan a 995 px | Visibles (559–616 px) |
| Rol buscado | No se ve. «Busco roles de ciencia de datos y ML…» estaba a ~2 320 px, detrás de la pista del alejamiento | No se ve. La misma línea estaba a ~2 030 px |
| GitHub / LinkedIn | Solo en el pie | Solo en el pie |

**Propuesta de valor.** El lema («Hago que la IA y los datos funcionen en el mundo real.») y el párrafo son claros y suenan a AI engineer aplicado. Lo que faltaba era el dato que un reclutador busca primero: «¿está buscando? ¿para qué rol? ¿dónde?». Esa línea existía, pero quedaba debajo de 150 svh de pista de scroll; casi nadie la veía. Se respeta la decisión del 2026-11-30 (sin eyebrow de puestos bajo el nombre): la disponibilidad va como línea de estado, no como título.

**CTA a CV, contacto y agenda.**
- CV: no hay PDF. Sobre mí dice «CV (PDF) próximamente» en los 5 idiomas. Es el hueco más caro para empleo.
- Contacto: formulario con Turnstile y botón en el hero. En móvil no se veía sin scroll y el enlace del menú queda fuera de la pantalla.
- Agenda: no existe enlace para agendar llamada (Cal.com, Calendly o similar).

**Proyectos (problema → método → resultado).** La colección `projects` tiene `problem`, `approach` y `role`, pero **no tiene campo de resultado y no hay ninguna cifra real** de los proyectos en el repo: ni métricas de GridForecast (cobertura de intervalos, MAE/pinball, backtesting), ni PR-AUC o recall de Sentinel-X, ni resultados del PINN. Las tarjetas del inicio solo muestran el tagline y el stack; la página Proyectos muestra problema, enfoque y rol. No se reescribieron con resultados porque eso exigiría inventar números. Las demos de servicios (`/demos/forecast-lab`, `/demos/kpi-dashboard`) usan datos sintéticos y lo dicen; no cuentan como resultado.
- Además, el título «Atmospheric water harvesting with PINNs» y «Machine Learning diploma · UAEMex» salen en inglés en todos los idiomas (`title` es un string, no bilingüe).

**Stack.** Sobre mí lista Data & ML, plataformas y herramientas; los nombres de los grupos estaban fijos en inglés en las 5 versiones (corregido, ver §7). Experiencia: «AML / riesgo financiero, Snowflake, PySpark, Azure ML», sin empresa, fechas ni alcance.

**GitHub / Kaggle / publicaciones.** GitHub y LinkedIn en el pie y en `sameAs`. Kaggle: no aparece en el sitio ni en `site.ts` (hay notebooks de Sentinel en Kaggle según notas internas, pero no el URL del perfil). Publicaciones: la colección `posts` todavía no existe; el único material publicado enlazado es el video del PINN en YouTube.

**Prueba social.** No hay testimonios, logos, citas ni casos de clientes, y no se deben inventar. Lo real que ya existe y se puede destacar: Beca Semillero de Investigación UAEMex 2026, Diplomado en ML UAEMex 2026, equipo de 3 en GridForecast con Jalil a cargo de datos, infraestructura, modelado y presupuesto.

## 2. SEO para «Jalil», «mrjalil» y «Jalil Muñoz Robles»

| Pieza | Estado | Nota |
|---|---|---|
| Schema `Person` | Existe (`src/lib/jsonld.ts`, desde 2026-12-04) | `@id` estable, `alternateName` [Jalil, mrjalil, Jalil Muñoz, Mr Jalil], `alumniOf`, `hasCredential`, `knowsAbout`, `knowsLanguage`, validado contra schema.org |
| `sameAs` | LinkedIn, GitHub, YouTube (Jaltus) | Falta Kaggle, Google Scholar/ORCID (si hay), Workana (pendiente desde 2026-12-04). `image` vacío: no hay retrato |
| Títulos | «Jalil Muñoz Robles (mrjalil) · rol» en el inicio | Bien para las tres consultas |
| Meta description | **Repetida**: Sobre mí, Proyectos, Ahora y Contacto usaban la del inicio | Corregido (§7) |
| OG images | Una por idioma (`public/og/<lang>.png`, 1200×630), la misma en todas las páginas | Por página (Proyectos, Servicios, cada servicio) quedaría mejor al compartir; prioridad media |
| Sitemap | `@astrojs/sitemap` con `lastmod` y hreflang | Listaba 10 páginas `noindex` (contacto enviado/error). Corregido (§7) |
| hreflang | En `<head>` y en el sitemap, con `x-default` | Bien |
| robots.txt | Abierto, con GPTBot, ClaudeBot, PerplexityBot y Google-Extended | Bien |
| llms.txt / llms-full.txt | Existen (en/es) | Bien. Cuando haya CV, Kaggle o resultados, agregarlos ahí |
| **Canónicas y barra final** | **Problema**: la canónica, hreflang, `og:url`, el JSON-LD y el menú apuntan a `/about`, pero Cloudflare responde **307 → `/about/`** en todas las páginas (verificado con curl en el sitio en vivo). El sitemap lista `/about/` | Señales cruzadas: la canónica apunta a una redirección temporal. Arreglo propuesto: `assets.html_handling: "drop-trailing-slash"` en `wrangler.jsonc` y que el sitemap emita sin barra (o al revés, todo con barra). Cambia el ruteo en producción: no se hizo sin el sí de Jalil |

## 3. Rendimiento (Lighthouse móvil, inicio, build propio)

Lighthouse 13.8.0, `--form-factor=mobile` (4× CPU, red lenta simulada), Chromium de Playwright sin GPU, contra `astro preview --port 4340`.

| Corrida | Perf | FCP | LCP | TBT | CLS | SI |
|---|---|---|---|---|---|---|
| Antes 1 | 66 | 908 ms | 1 435 ms | 13 150 ms | 0 | 5 320 ms |
| Antes 2 | 62 | 910 ms | 1 438 ms | 19 506 ms | 0 | 8 060 ms |
| Antes 3 | 67 | 908 ms | 1 435 ms | 9 490 ms | 0 | 4 618 ms |
| Después 1 | 68 | 908 ms | 1 435 ms | 11 023 ms | 0 | 3 830 ms |
| Después 2 | 67 | 907 ms | 1 434 ms | 9 553 ms | 0 | 4 373 ms |
| Después 3 | 70 | 906 ms | 1 433 ms | 3 658 ms | 0 | 2 697 ms |

Accesibilidad, SEO y buenas prácticas: 100 en las 6 corridas. Los cambios de este plan no tocan el rendimiento; la diferencia es ruido del TBT.

**Tareas largas principales** (antes): chunk `hero.*.js` de 1.1 a 5.1 s cada una (armado de la escena y primeros cuadros), «Unattributable» de 3 a 8 s justo después del montaje (trabajo de GPU emulada: SwiftShader), `_lighthouse-eval.js` de 1.5 a 3.6 s (es del propio Lighthouse) y una de ~0.8 s cerca de los 650 ms (también aparece en Sobre mí).
- Con `?still=1` (un solo cuadro) el TBT siguió en 17.8 s y con banderas de GPU en 12.2 s: el costo es el montaje de three.js y el trabajo de GPU en una máquina sin GPU real, no solo el bucle de animación.
- Referencia: Sobre mí (sin escena 3D) da Perf 79, LCP 758 ms, TBT 961 ms.
- LCP (1.4 s) y CLS (0) ya están bien. El criterio del proyecto (Lighthouse ≥ 90 en móvil) **no se cumple en el inicio** en laboratorio. PageSpeed Insights no se pudo consultar (cuota diaria agotada); falta medir en un teléfono real, como ya decía la ficha de la fase 1a.
- Opciones (decide Jalil, cambian lo que se ve): montar la escena en móvil hasta el primer toque o scroll (como ya hace el fondo de secciones), bajar más la geometría en `small`, o dejar el póster en móvil con `Save-Data` o `deviceMemory ≤ 4`.

## 4. Accesibilidad
- axe corre en e2e (`e2e/a11y.spec.ts`). Revisé con axe (wcag2a/aa, 21aa, 22aa) el inicio en en/es/de, Sobre mí y Proyectos en es, en escritorio y Pixel 7, después de los cambios: 0 violaciones.
- Pendiente menor: el menú móvil esconde Servicios, Muestras, Ahora y Contacto tras un scroll horizontal sin pista visual.

## 5. Huecos de i18n
- Nombres de los grupos del stack en Sobre mí fijos en inglés (corregido).
- Títulos de proyectos en inglés en todos los idiomas (`title` no es bilingüe).
- llms.txt solo en/es y muestras solo en español: es por diseño (decisiones 2026-11-25 y 2026-12-04).
- pt/fr siguen como traducción asistida, sin marca visible de «machine-assisted» en el sitio.

## 6. Embudo de servicios
- Bien: precios públicos «desde» + IVA con MXN/USD, cada servicio dice qué número reporta, el paquete llega prellenado al formulario, demos interactivas con aviso de datos sintéticos y 6+ sitios de muestra.
- Faltan: enlace a Servicios desde el inicio (solo está en el menú); agenda para una llamada; prueba social real (casos o testimonios: no hay ninguno y no se inventan); un caso completo propio (por ejemplo GridForecast o este mismo sitio) con antes/después medible.
- Riesgo de mensaje: el mismo inicio habla a reclutadores y a clientes. Hoy gana el reclutador, que es lo que pide CONTEXTO.md; Servicios conviene enlazarlo con una línea discreta y no con un tercer botón.

## 7. Tabla priorizada (impacto × esfuerzo)

Impacto y esfuerzo: A = alto, M = medio, B = bajo. «Jalil» = necesita información o decisión que solo él tiene.

| # | Punto | Impacto | Esfuerzo | ¿Jalil? | Estado |
|---|---|---|---|---|---|
| 1 | Botones de proyectos y contacto en la primera pantalla en móvil; disponibilidad («Busco roles…») y GitHub/LinkedIn dentro de la placa del hero | A | B | No | **Hecho** |
| 2 | Meta description propia en Sobre mí, Proyectos, Ahora y Contacto (nombre + rol + párrafo de la página), en los 5 idiomas | M | B | No | **Hecho** |
| 3 | Sitemap sin páginas `noindex` (contacto enviado/error, 404) | M | B | No | **Hecho** |
| 4 | Nombres de los grupos del stack de Sobre mí traducidos | B | B | No | **Hecho** |
| 5 | CV descargable en/es y botón «CV» junto a Contacto en el hero y en Sobre mí | A | B | **Sí**: ¿me pasas el PDF del CV en inglés y en español (o lo armamos desde LinkedIn)? | Pendiente |
| 6 | Canónica = URL que responde 200 (hoy apunta a un 307 por la barra final) | A | M | **Sí**: ¿apruebas cambiar `html_handling` en `wrangler.jsonc` (afecta el ruteo en producción)? | Pendiente |
| 7 | Resultado con cifras reales en las tarjetas (campo `result` en `projects`) | A | M | **Sí**: ¿qué números reales puedo citar de GridForecast (cobertura del intervalo, error en backtesting), Sentinel-X (PR-AUC, recall, dataset) y el PINN? | Pendiente |
| 8 | Perfil de Kaggle (y Scholar/ORCID si existen) en `sameAs`, pie y llms.txt | M | B | **Sí**: ¿cuál es el URL de tu perfil de Kaggle? ¿Tienes ORCID o Google Scholar? | Pendiente |
| 9 | Retrato en Sobre mí y en `Person.image` | M | B | **Sí**: ¿me mandas una foto que te guste para el sitio? | Pendiente (desde 2026-12-04) |
| 10 | Enlace para agendar llamada (Cal.com gratis) en Contacto y Servicios | M | B | **Sí**: ¿quieres agenda pública? ¿Con qué cuenta? | Pendiente |
| 11 | Experiencia con contexto (empresa o sector, fechas, alcance) en Sobre mí | A | B | **Sí**: ¿puedo nombrar la empresa del trabajo de AML/riesgo y las fechas? | Pendiente |
<<<<<<< main
| 12 | TBT del inicio en móvil (≥ 3.6 s en laboratorio) | A | M | **Sí**: ¿aceptas que en móvil la escena 3D arranque al primer toque o scroll y que antes se vea el póster? | Pendiente |
| 13 | OG image por página (Proyectos, Servicios, cada servicio) | M | M | No | Siguiente |
| 14 | Línea discreta «¿Buscas un sitio o un modelo para tu negocio? → Servicios» en el inicio | M | B | No (copy nuevo en 5 idiomas: conviene que Jalil lo revise) | Siguiente |
| 15 | Títulos de proyectos bilingües (PINN y Diplomado) | B | B | No | Siguiente |
=======
| 12 | TBT del inicio en móvil (≥ 3.6 s en laboratorio) | A | M→A | **Sí**: el póster actual no coincide con la escena 3D (§9); ¿aceptas un cambio visible póster→3D o prefieres invertir en un póster nuevo? | Prototipado, no entregado |
| 13 | OG image por página (inicio, Sobre mí, Proyectos, Servicios, Contacto, muestras) en los 5 idiomas, más una por muestra | M | M | No | **Hecho** (ronda 2) |
| 14 | Línea discreta «¿Buscas un sitio o un modelo para tu negocio? → Servicios» en el inicio | M | B | No (copy nuevo en 5 idiomas: conviene que Jalil lo revise) | Siguiente |
| 15 | Títulos de proyectos traducidos (PINN y Diplomado) | B | B | No | **Hecho** (ronda 2) |
>>>>>>> mejoras-venta

Y una pregunta de copy: la línea de disponibilidad dice «ciencia de datos y ML», pero la página Ahora y CONTEXTO.md también mencionan AI Engineer. ¿La cambio a «ciencia de datos, ML e ingeniería de IA»?

## 8. Lo que se construyó (puntos 1–4)
- **Hero** (`src/views/Home.astro`): la línea de disponibilidad (`home.open`) sale de la franja que quedaba debajo de la pista de scroll y entra a la placa, debajo de los botones, con GitHub y LinkedIn (`rel="me"`). En móvil los botones suben antes del párrafo (CSS `order`; el orden de foco no cambia porque el párrafo no es enfocable). Medido en el build: botones a 709 px de 839 en Pixel 7 (antes 896) y a 781 de 844 a 390 px (antes 995). En escritorio 1280 × 720 la disponibilidad termina a 707 px (en). En movimiento reducido el hero mide 363 px más que la escena en Pixel 7 (la prueba existente pide ≤ 400).
- **Descripciones** (`src/lib/meta.ts`): `Jalil Muñoz Robles · <rol>. <párrafo de la página>`, con textos que ya estaban traducidos.
- **Sitemap** (`src/lib/sitemap-filter.ts` en `astro.config.mjs`): de 157 a 147 URLs.
- **Stack de Sobre mí**: claves `about.stack.data|platforms|engineering` en los 5 idiomas.
- Pruebas: `src/lib/meta.test.ts`, `src/lib/sitemap-filter.test.ts`, `e2e/home-venta.spec.ts` (nuevo) y una aserción más en `e2e/seo.spec.ts`.
<<<<<<< main
=======

## 9. Ronda 2 (2026-12-12)

### 13 · Tarjeta OG por página — hecho
38 PNG de 1200×630 generados en el build (`src/pages/og/[...card].png.ts`): inicio, Sobre mí, Proyectos, Servicios (también la usan las páginas de cada servicio), Contacto e índice de muestras en los 5 idiomas, y una por cada uno de los 8 sitios de muestra (español, usada en todas sus subpáginas). Mismo diseño que el script anterior; el texto se dibuja como trazos con las fuentes Saira (fontkitten) y se rasteriza con sharp, así que no necesita navegador en CI ni en el deploy. Solo textos ya publicados en el sitio. Detalle en `docs/features/2026-12-12-og-por-pagina.md`.

### 15 · Títulos traducidos — hecho
`title` de `projects` acepta texto (nombre propio) u objeto por idioma. PINN: «Captación de agua atmosférica con PINN» (es, el nombre del repo), «Captação de água atmosférica com PINNs», «Captage de l’eau atmosphérique avec des PINN», «Atmosphärische Wassergewinnung mit PINNs». Diplomado: «Diplomado en Machine Learning · UAEMex» en es, pt, fr y de (nombre propio, como ya lo usan sus taglines).

### 12 · Arranque diferido del hero 3D — prototipado, no entregado
- **Póster vs. primer cuadro 3D** (`referencias/capturas/mejoras-venta/hero-{m,d}-{poster,3d}.png`): no coinciden. El póster SVG usa otra proyección (oblicua, fuera de escala) que la cámara en perspectiva de three.js: en móvil el Sol está a la derecha en el póster y centrado en 3D, con otro tamaño; los planetas caen en otros lugares, el póster no tiene las órbitas grandes ni la textura de granulación, y las rocas son otras. `?still=1` es la escena 3D sin animación, no una imagen; en `public/` no hay ningún still. Un still prerenderizado tampoco serviría: el encuadre se recalcula según la proporción de la ventana y los planetas cambian con la fecha.
- Hoy ese cambio ya ocurre (fundido de 600 ms entre ~1 y 2 s tras `load`). Diferirlo a 4 s o al primer gesto haría que el visitante mire el póster más tiempo y vea el salto con más claridad. Por la regla del encargo, no se entrega.
- **Lo que daría**, medido con un prototipo temporal (primer gesto o 4 s; revertido, no queda en el código). Lighthouse móvil, 3 corridas, mismo build:

| | Perf | LCP | TBT | TTI |
|---|---|---|---|---|
| Antes 1 / 2 / 3 | 67 / 68 / 69 | 1 439 / 1 436 / 1 435 ms | 14 790 / 11 144 / 8 818 ms | — |
| Prototipo 1 / 2 / 3 | 70 / 75 / 70 | 1 435 / 1 445 / 1 290 ms | 2 989 / 1 342 / 3 931 ms | 3 989 / 2 308 / 4 893 ms |

  El TBT baja porque el montaje de three.js sale de la ventana que mide Lighthouse; el usuario lo sigue pagando después (a los 4 s o durante su primer scroll). Lo que queda es una tarea «Unattributable» de 1.6 a 4 s cerca de los 700 ms que no es del hero: aparece también en Sobre mí (~1 s) y probablemente es estilo, layout y pintura (póster SVG con cientos de nodos y `backdrop-filter` en la placa). Aun así el inicio no llega a 90.
- **Opciones para Jalil:** (a) aceptar un cambio visible póster→3D a cambio de ~10 s menos de TBT en laboratorio; (b) rehacer el póster con la misma proyección y encuadre que la escena (calculado en el navegador antes del primer cuadro: trabajo mediano-grande); (c) diferir solo en móvil con `Save-Data` o `deviceMemory ≤ 4`, donde el póster se queda; (d) atacar primero la tarea temprana de ~1–4 s (pintura del póster y desenfoque), que también pesa en las demás páginas.
- ¿Móvil o también escritorio? Solo móvil (`max-width: 767px` o `pointer: coarse`): en escritorio la escena es parte de la identidad, Lighthouse de escritorio no estrangula la CPU y el salto se notaría más en pantalla grande; la ganancia está en móvil.
>>>>>>> mejoras-venta
