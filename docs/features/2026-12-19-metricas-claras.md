---
feature: metricas-claras
fecha: 2026-12-19
estado: experimental
reutilizada: no
---
## Qué
Cada cifra de evidencia (Sentinel, Lever, Footnote, qml-bench, DocuLens) trae ahora una explicación en lenguaje llano:
`short` (una línea, tarjetas del hero) y `plain` (dos frases, franja Evidencia y caso de estudio). La jerga técnica
(PR-AUC, Hit@5, ATE…) queda abajo y en chico.
## Por qué
Una persona que vio la página no entendió a qué se referían los números (2026-12-19). Las frases solo reexpresan
las cifras del README (razones y porcentajes calculados de las mismas barras), sin datos nuevos.
## Archivos
- src/content.config.ts (campos `short` y `plain` opcionales en `evidence`)
- src/content/projects/{sentinel,lever,footnote,qml-bench,doculens}.yaml (5 idiomas)
- src/views/Home.astro, src/components/CaseStudy.astro
## Cómo probarla
`npm run build`, abrir `/es/` (tarjetas del hero y franja Evidencia) y `/es/projects#sentinel`.
