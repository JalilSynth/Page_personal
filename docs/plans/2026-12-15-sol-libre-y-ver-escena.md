# Plan: Sol a la vista en el hero, enfoque al Sol y modo «Ver escena»

- Fecha: 2026-12-15 · Rama: `claude/project-thread-jkladx` · Pedido por Jalil en el proyecto de Claude: «en el hero, los
  nuevos rectángulos tapan el sol, distribuye mejor el espacio para que se vea, y añade una opción de enfoque al sol»;
  «pon la opción de hide del menú de la escena en el menú que se abre»; «añade una opción de ver escena, donde ocultes
  todos los cuadros, con un botón discreto para volver a mostrar todo, y otro para abrir solamente el menú de escena».

## Qué se hace

1. **Sol libre (escritorio)**: las 4 tarjetas de evidencia se compactan (nombre y cifra en una línea); «¿Qué es real
   aquí?» baja a la fila del HUD (habla de esos datos); el botón del menú usa la etiqueta corta («Controles») y el título
   largo va dentro del panel. La columna de la derecha baja de ~420 px a ~260 px y el Sol queda completo a 1280, 1440 y
   1920 px. La columna es `sticky` abajo para que las cifras sigan sobre el pliegue en 1280 × 720.
2. **Enfocar → El Sol**: nueva opción en el menú. La cámara viaja al Sol de frente, más cerca que la vista general; con
   el Sol enfocado el halo y la CME van completos y el clic en el Sol sigue lanzando tormentas. Se puede girar alrededor
   igual que con los planetas.
3. **«Ocultar controles ×»** arriba del panel del menú: lo cierra y devuelve el foco al botón que lo abrió.
4. **«Ver escena»**: esconde la placa, la evidencia, el HUD y la pausa. Quedan dos botones discretos: «Mostrar todo» y
   «Controles» (abre solo el menú de la escena). Escape o el scroll hacia abajo regresan los cuadros.
5. 5 idiomas, pruebas e2e (enfoque al Sol, ocultar desde el panel, «Ver escena») y ficha.

Sin cambios en el póster calculado ni en la cámara de la vista general.
