---
feature: academia-polar-dinamica
fecha: 2026-12-11
estado: experimental   # e2e escritos pero sin correr (los corre Jalil); pasa a viable cuando pasen
reutilizada: no
---
## Qué
Movimiento por scroll e interacción en la portada de «Academia Polar» (`/es/muestras/academia-polar`), sin cambiar la paleta ni la tipografía:
- **Ruta del temario** (sección «La ruta, de estrella en estrella»): un camino SVG que conecta Primaria, Secundaria, Preparatoria y la meta (examen de ingreso). El trazo se dibuja con el scroll (`stroke-dashoffset`) y cuatro estrellas, guiño a la estrella polar, se encienden cuando el trazo las alcanza.
- **Lugares libres del calendario**: cada uno de los 16 grupos trae una barra de lugares libres (de 10, cifras de ejemplo) que se llena una sola vez (`scaleX`) al entrar en pantalla, con el texto «3 lugares libres de 10» siempre presente.
- **Mini quiz** de 3 preguntas (matemáticas, física, inglés): se elige una opción, se pulsa «Comprobar» y la respuesta aparece con un estado correcto/incorrecto animado y texto en una región viva (`role="status"`). Resumen final y botón «Reiniciar». No guarda nada.

## Por qué
Plan aprobado de dar vida a la muestra sin recargarla: que el temario se sienta como un recorrido, que el calendario comunique cupo de un vistazo y que haya una interacción pequeña con retroalimentación inmediata. Todo respeta «reducir movimiento» y funciona sin JS.

## Cómo
- **Estado por defecto = estado final.** El HTML y el CSS traen el trazo completo, las estrellas encendidas, las barras llenas y las respuestas del quiz escritas. No hay clase añadida por JS para revelar contenido. El JS solo pone el estado «previo a animar» (atributos `stroke-dasharray/-offset`, `data-lit="no"`, `style.transform = scaleX(0)`) justo antes de animar lo que aún está debajo del pliegue; lo que ya se ve se deja como está (sin parpadeo ni CLS).
- **Solo transform y opacity** (más `stroke-dashoffset` del trazo, `pathLength="1"`). Estrellas: capa encendida con `opacity` + `scale`. Barras: WAAPI con `scaleX`, y al terminar se quita el estilo previo y manda el CSS. Quiz: caja de respuesta con `opacity`/`translateY`, marca con `scale` y una sacudida corta con WAAPI al fallar.
- **Ruta**: `IntersectionObserver` conecta/desconecta los listeners `scroll`/`resize` (pasivos); un `requestAnimationFrame` por cuadro calcula el avance con una «punta» a 65 % de la ventana (`avanceRuta`, `hitoEncendido`, `desfaseTrazo`). `ResizeObserver` mide el centro de las estrellas y ajusta el alto del SVG. Al llegar a 1 se fija el estado final y se desconectan observadores y listeners. Con la pestaña oculta se cancela el rAF y se pausan las animaciones WAAPI.
- **Carga**: `src/scripts/academia-polar.ts` solo hace `import()` del módulo de movimiento tras `load` y en reposo (`requestIdleCallback`, tope 2.5 s). Antes de `load` no corre nada pesado. Al añadirle un `import()` dinámico, el script de la demo dejó de ir inline y ahora es un archivo `/_astro/AcademiaPolar.astro_astro_type_script_index_0_lang.*.js` (1.6 KB gz); el CSP ya permitía `'self'`.
- **reduced-motion**: el JS no anima nada (solo corre el quiz) y el CSS fuerza el estado final (`!important` por si se activa con la página abierta); `<html data-pl-motion="reducido">`. Con movimiento normal queda `data-pl-motion="listo"` (lo usan los e2e).
- **Sin JS** (`@media (scripting: none)`): se ven la ruta completa, las barras llenas y, en el quiz, las preguntas con sus opciones y «Respuesta de ejemplo: …»; se ocultan los radios y los botones que no funcionarían.
- **Accesibilidad**: SVG decorativos `aria-hidden`; la ruta es una `<ol>` con encabezados `h3`; el quiz es `fieldset`/`legend` con radios nativos (flechas, Tab hasta «Comprobar», Enter); foco visible de 4 px; el color nunca va solo (ícono y texto en correcto/incorrecto, texto de lugares en las barras); sin gradientes, brillos ni vidrio.
- Datos puros y probados en `src/lib`: `academia-polar-ruta.ts` (paradas derivadas de los cursos, avance, hitos, desfase), `academia-polar-cupo.ts` (lugares libres de ejemplo) y `academia-polar-quiz.ts` (preguntas, `revisar`, `puntaje`, `resumen`).

## Archivos
- `src/lib/academia-polar-ruta.ts`, `src/lib/academia-polar-cupo.ts`, `src/lib/academia-polar-quiz.ts`, `src/lib/academia-polar-dinamica.test.ts` (15 pruebas)
- `src/components/academia-polar/Ruta.astro`, `Quiz.astro` (nuevos); `Calendar.astro`, `Includes.astro` (editados)
- `src/scripts/academia-polar-motion.ts` (nuevo, lazy); `src/scripts/academia-polar.ts` (carga perezosa)
- `src/styles/academia-polar-motion.css` (nuevo); `src/layouts/AcademiaPolar.astro` (import)
- `src/pages/es/muestras/academia-polar/index.astro` (secciones de ruta y quiz)
- `e2e/academia-polar.spec.ts` (nuevo, 6 pruebas con movimiento, reduced-motion y 320 px, y 1 sin JS)

## Cómo probarla
- `npx vitest run` (pruebas de ruta, cupo y quiz) y `npx astro build`.
- `npx playwright test e2e/academia-polar.spec.ts` (la corre Jalil con su servidor).
- A mano: bajar por la portada y ver cómo se dibuja la ruta; activar «reducir movimiento» en el sistema (todo aparece de golpe); desactivar JavaScript en el navegador (ruta completa y respuestas del quiz escritas).

## Decisiones y pendientes
- Los lugares libres (y que haya grupos «llenos») son cifras inventadas; la sección lo dice. No se aparta nada en la inscripción simulada.
- Si el sitio dejara de ser demo, el quiz debería salir de la portada o pasar a una página propia.
- Las pruebas e2e no se corrieron en esta tarea; el caso sin JS depende de que Chromium resuelva `(scripting: none)` con `javaScriptEnabled: false`.

## Pulido de diseño (2026-12-11)
Sin etiquetas sobre los títulos (el detector las marca como genéricas): la insignia «Ejemplo» pasa al título. `text-wrap: pretty` en párrafos. Detector 0 en 1280 y 390; Lighthouse móvil 100/100/100/100, LCP 0.8 s, CLS 0.
- Academia Polar: fondo hielo (#eef3fb) en vez de crema, más acorde a la marca.

## Iceberg 3D (2026-12-12)
La animación del trazo SVG de la ruta se sustituyó por una escena 3D (iceberg y camino de estrellas): ver `docs/features/2026-12-12-academia-polar-3d.md`. El trazo SVG queda como respaldo fijo y `avanceRuta`/`hitoEncendido`/`desfaseTrazo` dieron paso a `avanceTramos`.
