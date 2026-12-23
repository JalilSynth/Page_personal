# Plan: Inkeleon dentro del sitio y repos nuevos en Proyectos

Fecha: 2026-12-23 · Estado: pedido por Jalil («añádelos a la página», «incorporarlo»); construido en rama, se publica solo con su sí.

## Decisión
Inkeleon corre completo en el navegador, en `/demos/inkeleon`. La interfaz es la del repositorio, sin cambios; las reglas de su
servidor (Python) se reescribieron en TypeScript y guardan en IndexedDB.

## Alternativas descartadas
- **Alojar el servidor aparte e incrustarlo:** otra cuenta que mantener, arranque lento en planes gratis y texto de visitantes en un servidor.
- **Python en el navegador (Pyodide):** varios MB de descarga y `unsafe-eval` en la CSP.
- **Solo tarjeta con enlace:** no deja ver lo que distingue al proyecto, que es el choque entre dos personas.

## Alcance
1. Demo con Ana y Ben lado a lado (en celular, uno a la vez), botón que provoca el choque y botón para empezar de nuevo.
2. Tarjeta destacada en Proyectos y ficha en los 5 idiomas.
3. Fichas de sismo-forecast-mx, Escriba y pausas-activas.

## Fuera de alcance
- Repos privados (replicador-conjectures, gpu-media-pipeline): los decide Jalil.
- Traducir la interfaz de Inkeleon, que está en inglés.
