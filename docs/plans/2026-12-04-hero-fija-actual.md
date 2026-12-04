# Plan: vista fija del hero con el estilo actual (reduced-motion)

- Fecha: 2026-12-04 · Rama: `hero-fija-actual`
- Aprobación: mensajes de Jalil por Telegram (2026-12-04, ids 208, 209 y 211): «hay que cambiar la imagen fija que parece de versiones anteriores por una fija con el estilo actual», «que se vean todos los planetas en la escena».
- Estado: implementado en la rama; vista previa enviada. No se fusiona a `main` sin el sí de Jalil.

## Problema
Con `prefers-reduced-motion` (en Windows: «Efectos de animación» apagados), el hero mostraba el póster SVG de las primeras versiones y parecía una versión vieja del sitio.

## Decisión
1. Con reduced-motion, la escena 3D se monta **congelada**: un solo cuadro, sin bucle de animación, sin rocas con física, sin pulso del Sol, sin sucesos del cielo, sin cursor y sin pista de scroll.
2. El cuadro es la vista final del alejamiento: los 8 planetas del día con órbitas, anillo de polvo y etiquetas en el idioma de la página. Usa el mismo código que el alejamiento (`zoom.ts`), que se descarga antes del primer cuadro.
3. El Sol queda al centro del área que no tapa el texto: a la derecha de la placa en escritorio y arriba del texto en móvil. Se corre el centro de proyección (`setViewOffset`), y la órbita de Neptuno cabe en el 84 % de esa área. Las etiquetas no salen de ella.
4. Las lecturas en vivo del HUD se ocultan (`is-frozen`): no hay nada en movimiento que medir.
5. El póster SVG queda solo para quien no tiene WebGL2 o JS.
6. Peso: el cálculo del área libre va en `zoom.ts` (chunk perezoso). El chunk 3D inicial solo suma el modo congelado.
