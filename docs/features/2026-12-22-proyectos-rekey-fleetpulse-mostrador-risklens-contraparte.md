---
feature: proyectos-dic-22
fecha: 2026-12-22
estado: experimental
reutilizada: no
---
## Qué
Cinco proyectos nuevos en Proyectos, en los 5 idiomas, tomados de `ops/coordinación-proyectos.md`
(anotados por el chat de proyectos): rekey, FleetPulse, Mostrador, RiskLens y Contraparte.
RiskLens (AUC 0.777 vs scorecard 0.746) y Contraparte (recall 0.848 vs RapidFuzz 0.365 y exacta 0.170)
entran como casos de estudio con `evidence`, porque tienen cifra en escala 0-1 contra un baseline.
Los otros tres van como tarjetas con sus resultados en texto.
## Por qué
Jalil pidió subir los proyectos que el chat de proyectos dejó listos.
## Reglas respetadas
- Cifras copiadas tal cual del archivo de coordinación (fuente: README y `results/` de cada repo).
- Contraparte sin enlaces: repo privado hasta el concurso (cierre 11 ene 2027).
- RiskLens sin cifras de la réplica en SAS ni de la calificación humana (aún no existen).
- Notas de cada proyecto (límites, «no decir que…») reflejadas en Resultados o Estado.
## Archivos
- src/content/projects/{rekey,fleetpulse,mostrador,risklens,contraparte}.yaml
## Cómo probarla
`npm test` y `npm run build`; abrir `/es/projects/#risklens` y `/es/projects/#contraparte`.
## Actualización (2026-12-22, segunda tanda)
- Validador (validación independiente de IA generativa estilo SR 26-2) agregado como tarjeta.
- Contraparte ya es público: repo y demo enlazados. RiskLens y Contraparte mencionan en Estado
  los hallazgos del Validador (corrección probada allá, aún no aplicada en sus repos).
