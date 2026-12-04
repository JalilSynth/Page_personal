# Plan: los 8 planetas en el hero con alejamiento de cámara ligado al scroll

- Fecha: 2026-12-04 · Rama: `hero-sistema-completo`
- Aprobación: mensaje de Jalil por Telegram (2026-12-04, id 183). Ese mensaje cuenta como aprobación del plan.
- Estado: implementado en la rama; vista previa enviada. No se fusiona a `main` sin el sí de Jalil.

## Comportamiento
1. Al cargar, el hero se ve igual que hoy: mismo encuadre de Júpiter, FOV 38, la misma luz y la misma placa de vidrio. Nada cambia hasta que el usuario hace scroll.
2. Al bajar, la cámara se aleja de forma continua, ligada al avance del scroll sobre el hero (scrub; sin snap ni scroll-jacking). Sale del cinturón (2.7 UA) hasta más allá de Neptuno y sube un poco sobre la eclíptica. Al final se ven los 8 planetas y el Sol. Al subir, el recorrido se revierte. Se puede interrumpir en cualquier punto.
3. Las rocas con física se desvanecen mientras la cámara sale del cinturón. Cuando ya no se ven, su simulación se detiene por completo y vuelve al regresar. Desde lejos, el cinturón se insinúa como un anillo de polvo tenue y estático, sin física.
4. La física es la de siempre: longitudes medias reales para la fecha en los 8 planetas, fases reales, Urano con su eje de 97.8° y Saturno con anillos. Distancias y tamaños usan la misma compresión (`compressR`, `size`).
5. Al alejarse aparecen las órbitas como trazos HUD finos y el nombre de cada planeta en los 5 idiomas, con estilo UNSC. No tapan el texto: aparecen cuando el texto ya se fue.
6. El texto del hero sube con el scroll como cualquier contenido y se desvanece (entre el 15 % y el 50 % de su salida) antes de que aparezcan las etiquetas.
7. Con `prefers-reduced-motion` no hay alejamiento ni rocas: se ve el encuadre inicial fijo (el póster) y el hero no reserva espacio extra de scroll. Sin WebGL, el póster SVG incluye una vista de los 8 planetas que aparece con el mismo scroll.

## Decisiones técnicas
1. **Layout**. `.hero` pasa a ser la pista de scroll: un grid de dos filas. La fila 1 es el hero de siempre (el texto, `.hero__inner`) y la fila 2 es la pista. La «escena» (`.hero__stage`: póster, canvas y etiquetas) abarca las dos filas con `position: sticky` justo debajo del encabezado; un sticky solo viaja dentro de su área de grid. El texto no depende de la altura de la escena. La pista se reserva solo con CSS bajo `@media (scripting: enabled) and (prefers-reduced-motion: no-preference)`, así que existe desde el primer render y no hay CLS. `hero-boot.ts` lleva el avance `p ∈ [0, 1]` con un listener pasivo de scroll y un rAF. Escribe `opacity` directo en el texto y en el póster; no usa variables CSS en el hero, que invalidarían el estilo de todo el SVG en cada frame. El avance queda en `data-p`.
2. **Marco**. En móvil, hoy el canvas es una franja de 440 px. Ahora ocupa toda la escena, pero solo se dibuja el «marco» con `setViewOffset` y `setScissor`. En `p = 0` el marco es la franja de 440 px, así que la imagen es idéntica y el costo de dibujo es el de hoy. Con el scroll, el marco crece hasta el alto visible. En escritorio el marco es el canvas completo desde el inicio.
3. **Cámara**. Va por la misma longitud (`camLon`, la del encuadre de Júpiter). El radio crece en escala logarítmica, `ρ(p) = ρ0·(ρ1/ρ0)^p`, y la elevación sube de 14° a ~24° (34° en pantallas verticales). El punto de mira pasa del encuadre actual al Sol. `ρ1` se calcula al redimensionar: es el menor radio en el que la órbita de Neptuno y el Sol caben en el 84 % del área visible.
4. **Luz**. El material toon ya no decae con la distancia: usa la dirección hacia el Sol (`dot(n, sol − p)`), no una `PointLight` con 1/r². Por eso los planetas exteriores se ven con la misma exposición y la fase es la geométrica real. Queda documentado en la spec y en la ficha.
5. **Rocas**. El material de las rocas tiene alfa. `fade = 1 − smoothstep(0.04, 0.22, p)`. Con `fade = 0` se ocultan y `Stepper.advance` no corre. El cinturón instanciado deja de actualizarse cuando el anillo de polvo lo sustituye (`p > 0.55`).
6. **Etiquetas**. Overlay SVG `aria-hidden` dentro de la escena, en mono y versalitas. Llevan un marcador de tamaño fijo en px y una línea guía cuando la etiqueta se aparta. Se acomodan con una función pura (`src/lib/labels.ts`, con prueba) que comparten el póster (en el build) y la escena.
7. **Chunk**. El alejamiento, las etiquetas y el polvo van en `src/scene/zoom.ts`, que se importa la primera vez que `p > 0`. No importa `three`: recibe de `hero.ts` lo que necesita, para no partir three en otro chunk. El chunk del hero solo suma el gancho de progreso, el alfa de las rocas y el marco. Tope: 140 KB gz, medido con gzip -6.
8. **Datos**. `sky.ts` completa `MEAN` y `AU` con Saturno, Urano y Neptuno (Standish, JPL). `poster.ts` completa `RADII`. Una prueba de Vitest compara `meanLongitude` con `orbits.longitude` en los 8 planetas.
9. **i18n**. Claves `planet.<id>` en en/es/pt/fr/de. Viajan al canvas en `data-labels` y el póster las usa en el build.
10. **Rendimiento**. DPR acotado (1.5 en móvil y 2 en escritorio, como hoy). La escena se pausa fuera de pantalla. Lighthouse móvil del inicio hoy da 72 por una tarea larga de 1.8 s al montar la escena. Se parte el montaje en tareas cortas y se precompilan los shaders con `compileAsync` antes del primer dibujo. Si no llega a 90 tras dos intentos, se anota en COORDINACION.

## Pruebas y cierre
- Build y `astro check` en 0. Vitest con las longitudes de los 8 planetas y el acomodo de etiquetas.
- e2e + axe: scroll de ida y vuelta, reduced-motion, sin errores de consola y los 5 idiomas.
- Detector completo a 1280 y 390 px.
- Ficha en `docs/features/` y línea en el CHANGELOG.
- Vista previa con `wrangler versions upload` (sin deploy). Capturas al 0, 50 y 100 % en 1280 y 390 px, más un video corto del scroll.
