# Plan: proyectos nuevos y portafolio de nivel 2

- Fecha: 2026-12-13 · Rama: `claude/project-thread-aaygx9` · Pedido por Jalil en el proyecto de Claude.
- Regla: nada de logros ni métricas inventadas. Cada cifra sale del README del repo.

## Qué encontré

Repos públicos de JalilSynth que no están en Proyectos:

| Repo | Qué es (según su README) | Cifra real |
|---|---|---|
| `footnote-financial-rag` (13 dic) | RAG agéntico sobre reportes SEC, evaluación primero, citas a página, gate de CI | Hit@5 0.587 (IC 0.51–0.67) contra 0.107 de BM25 con un solo índice, FinanceBench, 150 preguntas |
| `redline-ple-harness` (13 dic) | Harness de agentes para Physical-Engineering's Last Exam: registro de requisitos, compuerta de formato, revisor con contexto limpio | Sin resultados publicados aún |
| `brave-connector-mcp` (4 dic) | Servidor MCP que llena postulaciones en su propio Brave con candados en código | — |
| `gta6-clip-pipeline` | El pipeline de Jaltus | Se agrega como enlace a la tarjeta de Jaltus |

Qué piden los reclutadores de DS / AI engineer (DataExpert, DataTalks.Club, Towards Data Science, 2026): 3–5 proyectos de punta a punta con **métrica contra un baseline**, evaluación y límites explícitos, arquitectura, demo o código que corra, CV a un clic, y el sitio actualizado. Hoy Proyectos es un muro de texto con 9 tarjetas iguales y la cifra escondida a mitad de cada tarjeta.

## Qué se hace

1. **Proyectos nuevos**: Footnote, Redline y Brave Connector en los 5 idiomas; repo del pipeline en Jaltus.
2. **Proyectos como casos de estudio**: arriba 3 destacados (Sentinel, Lever, Footnote) con la cifra grande y una gráfica SVG hecha con los números del README (modelo contra baseline). Abajo, el resto en tarjetas compactas con filtro por tipo (Agentes · ML y datos · Física · Web y contenido). Problema y enfoque siguen ahí, con mejor jerarquía.
3. **Inicio**: franja de evidencia con las 3 cifras, cada una lleva a su proyecto.
4. **Nivel visual** (mismo estilo UNSC, oscuro): esquinas tipo HUD en tarjetas, luz que sigue al cursor (como los botones 3D), entrada escalonada al hacer scroll, chips de estado más claros. Solo CSS y un script mínimo; respeta `prefers-reduced-motion`; nada de cargar three.js extra.
5. **Presupuesto**: PageSpeed móvil sin bajar de lo actual; e2e y axe en verde.

## Lo que pide su decisión

- **CV descargable**: hay PDFs en ES y EN, pero traen su teléfono y correo. Propuesta: publicarlos sin teléfono (el correo lo cubre el formulario). Si no, «CV muy pronto» se queda.
- **Deploy**: merge a `main` = deploy. Un solo sí al final, con capturas.
