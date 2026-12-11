---
feature: rivera-ochoa-dinamica
fecha: 2026-12-11
estado: experimental
reutilizada: no
---
## Qué
Movimiento sobrio en «Rivera & Ochoa» (`/es/muestras/rivera-ochoa`), pensado para dar confianza y no distraer:
- **Calculadora**: cada resultado (ISR e IVA) trae una gráfica de 3 barras que crecen con `transform: scaleY` (origen abajo, 320 ms) y cambian de altura al recalcular. Las barras son decorativas (`aria-hidden`); el pie de la gráfica repite las cifras en texto.
- **Proceso**: línea de tiempo cuyo avance sigue el scroll (`scaleX` en escritorio, `scaleY` en móvil) y pasos que se marcan al alcanzarse.
- **Blog**: las tarjetas que están bajo el pliegue entran una sola vez con fade y un desplazamiento corto.

## Por qué
La crítica de diseño pedía más vida sin perder sobriedad. Solo se anima `transform` y `opacity`; nada de animar layout, sin degradados morados/cian, sin puntos que brillan ni vidrio esmerilado. Paleta y tipografía de la demo sin cambios.

## Cómo
- **Estado por omisión = final.** El CSS ya deja todo visible (línea completa, pasos marcados, tarjetas sin cubierta). El JS solo pone el estado previo (`data-reached="false"`, `--p: 0`, `data-enter="pre"`) justo antes de animar y solo en lo que está bajo el pliegue, y arranca después de `load`. No se usa ninguna clase puesta por JS para revelar contenido, así que no hay parpadeo ni CLS.
- **Sin JS / `@media (scripting: none)` / `prefers-reduced-motion`**: estado final, sin transiciones.
- **Fade del blog con cubierta**: el texto nunca baja de `opacity: 1`; una cubierta (`::before`, color de la página) es la que baja su `opacity`. Así axe no mide contraste sobre texto semitransparente.
- **Rendimiento**: scroll con listener pasivo y `requestAnimationFrame`, solo mientras la línea de tiempo está en la ventana (IntersectionObserver); no pinta con la pestaña oculta; al terminar quita listeners y desconecta observadores.
- **Lógica pura** en `src/lib/rivera-ochoa-logic.ts`: `barRatios` (normaliza a 0–1 con mínimo visible), `avanceLinea` y `pasoAlcanzado`.

## Archivos
- `src/lib/rivera-ochoa-logic.ts`, `src/lib/rivera-ochoa.test.ts` (+10 pruebas)
- `src/scripts/rivera-ochoa-motion.ts` (nuevo), `src/scripts/rivera-ochoa.ts` (gráfica), `src/layouts/RiveraOchoa.astro`
- `src/pages/es/muestras/rivera-ochoa/index.astro`, `src/pages/es/muestras/rivera-ochoa/calculadora.astro`
- `src/styles/rivera-ochoa.css`
- `e2e/rivera-ochoa.spec.ts` (nuevo)

## Cómo probarla
- `npx vitest run`, `npx astro check`, `npx astro build`.
- `npx playwright test e2e/rivera-ochoa.spec.ts` (desktop y mobile): barras, línea de tiempo con scroll, tarjetas, reduced-motion, sin JS y axe.
- A mano: en `/calculadora` calcular un IVA y cambiar las compras; en el inicio bajar hasta «Cómo trabajamos» y al blog.

## Decisiones y pendientes
- La línea de tiempo avanza y no retrocede al subir una vez completada (se desconecta al terminar).
- Los e2e no se corrieron al escribirlos (los corre Jalil); revisar el fade del blog y la posición de los marcadores en móvil con una captura.

## Pulido de diseño (2026-12-11)
Sin etiquetas sobre los títulos (el detector las marca como genéricas): la insignia «Ejemplo» pasa al título. `text-wrap: pretty` en párrafos. Detector 0 en 1280 y 390; Lighthouse móvil 100/100/100/100, LCP 0.8 s, CLS 0.
- Rivera & Ochoa: fondo papel frío (#f1f2f4) en vez de crema y título del hero sin itálica y más contenido.
