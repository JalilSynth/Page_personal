---
feature: retratos-muestras
fecha: 2026-12-15
estado: experimental
reutilizada: no
---
## Qué
Los profesores de Academia Polar (4) y los médicos de Clínica Alba (7) dejan de ser avatares dibujados en SVG y pasan a ser retratos fotorrealistas de personas ficticias, generados con IA (Nano Banana Pro en Higgsfield, modo ilimitado, 0 créditos).
## Por qué
Jalil pidió que las personas de esas dos muestras se vean como fotos, no como figuras hechas por código.
## Archivos
- public/samples/academia-polar/v3/profes/<slug>-320.webp y public/samples/clinica-alba/v1/medicos/<slug>-320.webp (recorte cuadrado 320 px, WebP)
- src/lib/academia-polar.ts (`teacherPhoto`), src/lib/clinica-alba.ts (`doctorPhoto`); se quitaron `avatarSvg` y los colores de piel/cabello de los datos
- src/pages/es/muestras/academia-polar/index.astro, src/pages/es/muestras/clinica-alba/index.astro: `<img>` con alt «Retrato de … (persona ficticia)»
- src/lib/samples.ts: créditos de las imágenes generadas con IA
## Cómo probarla
`npm test` y abrir /es/muestras/academia-polar/#profesores y /es/muestras/clinica-alba/#medicos: cada tarjeta muestra una foto circular. La página aclara que los retratos son de IA y no de personas reales.
