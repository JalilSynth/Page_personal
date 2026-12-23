---
feature: replicador
fecha: 2026-12-23
estado: experimental
reutilizada: no
---
## Qué
Tarjeta de Replicador en Proyectos, en los 5 idiomas: auditoría independiente de Claude Conjectures.
## Por qué
El chat de proyectos lo anotó en `ops/coordinación-proyectos.md` y Jalil pidió revisarlo.
## Reglas respetadas
- Cifras cotejadas con el repo (README, `INFORME.md`, CSV de triaje y `.jsonl`), commit `301b5f2`.
- Se dice **nueve** conjeturas, no diez: las tablas del repo listan nueve; la 178 se auditó dos veces.
  Conteo por la tabla: 4 se reproducen (153, 65, 151, 9), 3 parciales o mixtas (177, 178, 193),
  1 no comprobable (275) y 1 no concluyente (176).
- El criterio previo al análisis se afirma solo desde la quinta auditoría; las cuatro primeras son post hoc.
- Con enlace al repo: público desde el 2026-12-23.
## Archivos
- src/content/projects/replicador.yaml
## Cómo probarla
`npm test` y `npm run build`; abrir `/es/projects/#replicador`.
