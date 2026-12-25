# Plan: sección de actividades de los reels

Fecha: 2026-12-25 · Estado: pedido por Jalil; construido en rama, se publica solo con su sí.

## Decisión
1. Página propia `/activities` en los 5 idiomas, con enlace en el menú después de Quantum + AI.
2. Un YAML por actividad en `src/content/activities/`. La serie y todos los enlaces salen de la carpeta en `jalilsynth-lab`.
3. Una actividad con cuaderno se puede abrir aunque su reel no exista; la tarjeta no lo menciona. Un reel publicado sin cuaderno
   dice que su actividad está en preparación y no enlaza nada.
4. Una serie sin actividades no se muestra. Machine Learning va primero: es la que ya tiene un cuaderno.
5. Enlace en el inicio, junto al canal: los reels mandan a «mrjalil.com».
6. El código vive en `jalilsynth-lab`; aquí solo se enlaza a Colab y a GitHub.

## Alternativas descartadas
- **Lista de lo que viene:** revelaría reels sin publicar.
- **Fichas ocultas con un campo `draft`:** este repositorio es público, así que también los revelaría.
- **Ejecutar Python dentro del sitio:** pesa mucho y abre la CSP; Colab ya lo resuelve.
