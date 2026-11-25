---
name: feature-library-index
description: Índice de la biblioteca de features web reutilizables de Jalil. Consultar SIEMPRE antes de implementar algo nuevo en cualquier sitio.
---
# Biblioteca de features web

| Feature | Estado | Qué hace |
|---|---|---|
| (vacía — se llena extrayendo features probadas de cqf y sitios nuevos) | | |

Cómo usarla:
1. Si una feature de la tabla cubre la necesidad y su estado es `probada` o
   `viable`, lee su `SKILL.md` (carpeta hermana con el mismo nombre) y síguelo.
2. Al reutilizarla, regístralo en `docs/features/` del sitio con
   `reutilizada: <nombre>@<versión>`.
3. Para agregar una feature nueva: copia `_plantilla-feature/` con el nombre de
   la feature, llena `FEATURE.md` y `SKILL.md`, y agrega la fila a esta tabla.
