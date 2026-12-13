# Plan: recomendaciones de estilo visual (sistema solar + evidencia primero)

- Fecha: 2026-12-13 · Rama: `claude/project-thread-igsqn1` · Pedido por Jalil en el proyecto de Claude («Todo suena bien, dale»).
- Viene de la investigación de portafolios (Lilian Weng, Jay Alammar, Brittany Chiang, Bartosz Ciechanowski, Bruno Simon,
  simone-dev, Árstraumur) y de lo que piden reclutadores y guías (titular específico, evidencia arriba, LCP ≤ 2.5 s,
  WCAG 2.2.2 y `prefers-reduced-motion`).
- Regla: nada de cifras inventadas. Las de la franja salen del campo `evidence` (README de cada repo); la explicación de
  Lever usa una simulación ilustrativa declarada como tal y las cifras de LeverBench del README.

## Qué ya estaba

- Texto primero: el póster calculado se dibuja antes de three.js; la escena baja después de `load`, visible y en ocioso,
  y en móvil espera al primer gesto o ~4 s. DPR tope 1.5 en móvil.
- `prefers-reduced-motion`: la escena se monta congelada (un cuadro, sin alejamiento).

## Qué se hace

1. **Evidencia arriba**: en el hero, al lado de la placa (escritorio) o justo debajo (móvil), una franja compacta con
   las 4 cifras contra baseline; cada una lleva a su caso en Proyectos. La franja grande de abajo se queda.
2. **Pausa (WCAG 2.2.2)**: botón «Pausar animación / Reanudar» en la barra del HUD; la escena deja de correr (dibuja el
   cuadro actual y se detiene). La elección se guarda en `localStorage`. Con reduced-motion no aparece (ya está quieta).
3. **Carga más ligera**: en equipos modestos (`deviceMemory` ≤ 4 o ≤ 4 núcleos) el DPR baja a 1. `Save-Data` ya
   tenía su regla (cielo de 1K), así que no se toca.
4. **«¿Qué es real aquí?»**: desplegable en la barra del HUD con lo que se calcula de verdad (longitudes medias de
   Standish para hoy, reloj 1 día = 10 s, cielo NASA SVS, gravedad de Newton del cursor sobre las rocas, sucesos como
   procesos de Poisson) y lo que está fuera de escala, declarado.
5. **Sin «—» en el HTML**: las lecturas en vivo se insertan desde un `<template>` solo cuando la escena arranca; sin
   JS ni WebGL no aparecen campos vacíos (los lectores de texto y los LLM veían «—»).
6. **Explicación interactiva de Lever** en Proyectos: un DAG (confusor, mediador, colisionador) con casillas para
   elegir qué controlar y una regresión que corre en el navegador sobre datos sintéticos; muestra el efecto estimado
   contra el real (0.5) y, al lado, las cifras reales de LeverBench. Sin JS se ve el resultado de «controlar todo».

5 idiomas, e2e y axe en verde; el chunk 3D no crece de forma notable.
