⚠️ DEGRADED: single-context (no hay herramienta de sub-agentes en esta sesión; Assessment A y B corrieron en el mismo contexto, B después de A)

# Critique de las demos de Datos (S2)

- **Fecha:** 2026-12-02 (archivo con fecha de la fase) · **Rama:** `demos-datos`
- **Alcance:** `/demos/kpi-dashboard`, `/demos/forecast-lab` (en y es) y la figura Anatomy de Datos en `/services`.
- **Evidencia:** capturas a 1280 y 390 px (build de producción con `astro preview`), axe (wcag2a/aa/21/22) en las 4 demos, medición de desborde horizontal en Pixel 7, `impeccable detect --github src/` (0 hallazgos tras quitar el fondo de cuadrícula de forecast-lab; el primer pase marcó `codex-grid-background` y se corrigió).
- **No hecho:** lector de pantalla real, Lighthouse y 60 fps en teléfono, WebKit/Firefox. El overlay en vivo del detector (`live-server`) no se usó.

## Veredicto de especificidad
Las dos demos no se confunden entre sí ni con UNSC. KPI: claro, verde-gris de salvia, riel de filtros y cifras en banda sin tarjetas. Forecast: azul-gris liso, tinta marino, mono para lo medido, barra de controles arriba y columna de marcadores. La figura sí es UNSC (oscura, cian/oro) porque vive dentro de `/services`.

## Puntuación (heurísticas de Nielsen, modo Operate)
| Heurística | KPI | Forecast |
|---|---|---|
| Visibilidad del estado | 4 (cada filtro recalcula todo; resumen en `role=status`) | 4 |
| Lenguaje del usuario | 3 (CAC, ROAS: definidos en «Cómo se define cada número») | 3 (WAPE/MASE definidos al lado) |
| Control y libertad | 3 | 3 |
| Consistencia | 4 | 4 |
| Prevención de errores | 4 (el último canal no se apaga; el origen se limita para que queden meses reales) | 4 |
| Reconocer, no recordar | 3 | 3 |
| Flexibilidad | 3 (cursor y deslizador comparten control) | 3 |
| Diseño minimalista | 3 | 3 |
| Mensajes de error | n/a | n/a |
| Ayuda | 3 | 3 |
| **Total** | **30/36 aplicables** | **30/36** |

## Hallazgos
**P0: ninguno. P1: ninguno.**

**P2 (no bloquean)**
1. Forecast, escritorio: la columna de métricas es más alta que la gráfica y deja un hueco bajo ella. Opción: mover «Qué significan los números» bajo la gráfica.
2. Forecast: con 80 % nominal el modelo cubre ~58–68 % en los valores por defecto. Es real (residuales dentro de la muestra) y la UI lo dice, pero un visitante podría leerlo como fallo de la demo. Decisión de Jalil: dejarlo como argumento a favor de calibración conformal o calibrar el intervalo.
3. KPI: la gráfica semanal solo tiene exploración con cursor o deslizador; no hay teclas de flecha sobre el SVG. El deslizador nativo cubre teclado y lector, pero es un control separado.
4. KPI: moneda en inglés sale «MX$» y en español «$». Correcto pero distinto; unificar si se prefiere.
5. KPI, 12 meses: la tabla de cohortes es ancha y se desplaza horizontalmente en móvil (región enfocable con nombre; sin desborde de página).
6. Figura: en escritorio queda aire bajo el encabezado del módulo (figura a la derecha). Aceptable; se puede subir el texto de la división o centrar verticalmente.
7. Fuera de S2 (observado): en `/services` a 390 px el selector de idioma del header queda cortado a la derecha. Viene de S1/fase 0; no se tocó.

## Fortalezas
- Cada número tiene su definición visible y los «n/a» (CAC sin gasto) no se disfrazan de cero.
- Los estados «sube/baja» no dependen solo del color (flecha, signo y texto para lector).
- La demo de forecast enseña su propio fallo (cobertura por debajo de lo nominal) en lugar de esconderlo.

## Detector (Assessment B)
`impeccable detect --github src/`: 0 hallazgos finales (1 corregido: fondo de cuadrícula decorativo). axe: 0 violaciones en las 4 demos y las 2 vistas de `/services` (desktop y mobile). Revisión manual de contraste en las tablas de calor: ink sobre los 4 tonos claros y blanco sobre el más oscuro, AA según axe.

Questions skipped: delegated run
