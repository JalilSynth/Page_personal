---
feature: hero-poster
fecha: 2026-11-26
estado: experimental
reutilizada: no
---
## Qué
Póster estático del hero en SVG, calculado en el build y sin JS: cielo de 150 estrellas con semilla (distribución de magnitudes ∝ 10^(0.5 m)), Mercurio–Marte en sus longitudes medias reales del día del build (elementos de Standish, JPL), Júpiter detrás del Sol, cinturón de 220 rocas que se desvanecen cerca de la cámara y 7 rocas de primer plano con cráteres. La lectura HUD muestra fecha, longitud media de la Tierra y número de estrellas.
## Por qué
Fase 0 lleva el hero estático; en la fase 1 la escena three.js se monta encima de este mismo póster y reutiliza `src/lib/sky.ts`.
## Archivos
- `src/components/HeroPoster.astro`, `src/lib/sky.ts`
## Concesiones declaradas
Órbitas circulares, `r = 6·UA^0.55`, radios ∝ R^0.55, vista oblicua (aplastamiento 0.3) desde el sur de la eclíptica. Las fases son aproximadas (desplazamiento del disco iluminado hacia el Sol).
## Cómo probarla
La longitud media de la Tierra para el 2026-11-26 sale ≈ 65°, coherente con el Sol en ≈ 245° geocéntrico.
