# Plan: controles de la escena del hero (velocidad del tiempo y enfoque de planetas)

- Fecha: 2026-12-13 · Rama: `claude/project-thread-igsqn1` · Pedido por Jalil en el proyecto de Claude: «Añade opciones para
  aumentar o reducir el tiempo, usa de base un día en la tierra, establece un máximo y un mínimo, ponlo en un menú
  desplegable donde puedas enfocar cada planeta».

## Qué se hace

1. **Menú «Controles de la escena»** (desplegable junto a «Pausar animación»), solo cuando la escena está viva y sin
   movimiento reducido.
2. **Velocidad del tiempo** con base 1 día terrestre = 10 s: botones − / + por pasos de 100, 50, 20, 10, 5, 2, 1 y 0.5 s
   por día (mínimo ×0.1, máximo ×20) y «Volver a 10 s». Solo cambia el reloj de los planetas, el Sol y la fecha del HUD;
   las rocas con física, el cinturón y los sucesos del cielo siguen en tiempo real.
3. **Enfocar**: «Vista general» y los 8 planetas. La cámara viaja (1.4 s, instantáneo en pausa) a unos radios del planeta,
   con el lado de día a la vista; en escritorio queda arriba a la derecha, lejos de la placa y de la evidencia. Mientras
   hay enfoque no se dibujan las rocas de primer plano. Al hacer scroll hacia el alejamiento el enfoque se suelta.
4. **Móvil**: «Pausar» y «Controles» van sobre la franja del canvas (se usan sin scroll); el panel se abre fijo abajo.
