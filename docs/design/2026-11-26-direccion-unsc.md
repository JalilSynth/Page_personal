# Dirección de arte: UNSC (decisión de Jalil, 2026-11-26)

Consola táctica de una nave: azul frío, oro como acento de descubrimiento, menús sobrios que dejan lucir el contenido. Inspirada en el lenguaje de las interfaces militares de ciencia ficción (proporciones, roles de color, materiales). No se usan logotipos, tipografías propietarias, nombres ni recursos de ninguna obra; «UNSC» es solo el nombre interno de la dirección y no aparece en el sitio.

Prototipo que Jalil ya vio y aprobó como base: `Documents\paleta-studio\designs\00-unsc-asteroides.html` (se abre con `Documents\paleta-studio\dist\index.html`, diseño «Inicio UNSC»). Sirve de referencia de comportamiento, no de código final: el sitio lo reimplementa en TypeScript con tokens.

## Paleta base (modo oscuro)

| Rol | HEX | Contraste con fondo |
|---|---|---|
| Fondo | `#070B12` | — |
| Superficie | `#0F1824` | — |
| Texto | `#E4ECF2` | 16:1 |
| Texto secundario | `#8FA3B5` | 7.6:1 |
| Primario (cian) | `#4FC3F7` | 9.9:1 |
| Acento (oro) | `#C8A24A` | 8.2:1 |
| Éxito / Alerta / Error | `#5BD68A` / `#F2B33D` / `#FF5A5A` | 10 / 10 / 6.5 |

`disenador` la convierte en tokens, verifica cada par en `docs/design/contraste.md` y decide con Jalil si habrá modo claro. Tipografías de partida: **Saira Condensed** (titulares, mayúsculas) y **Saira** (texto), servidas desde el sitio. Alternativa para comparar en Paleta Studio: la variante «Cubierta» (oliva `#7FB04A`, ámbar `#F0A030`, fondo `#11161A`).

## Botones de nave (decisión 2026-11-27; sustituye el aspecto de «Botones 3D» y «Botones: iluminación»)

Los botones son piezas de una nave en estilo NASA-punk: tecnología espacial creíble, mecanizada, con cada componente a la vista. Prototipo: clase `.shipbtn` en el diseño «Inicio UNSC» de Paleta Studio. Es lenguaje visual propio; no se copian piezas, logotipos ni franjas de ninguna obra.

**Componentes, de fuera hacia dentro**
- Bisel de chapa con esquina achaflanada, línea de panel y cuatro tornillos de ranura, cada uno girado distinto.
- Franja de aviso diagonal en el color del botón.
- Tres testigos en columna.
- Tecla del color principal del botón (primario, acento o acero), con canto: flota sobre el bisel y se hunde al presionar.
- Placa grabada con el texto, oscura, dentro de la tecla; estrías de agarre a la derecha.
- Matrícula estarcida (`SW-01 · PRY`): índice del botón y abreviatura real de su destino. Decorativa, `aria-hidden`.
- Barra de carga.

**La linterna**
- En reposo el botón está a oscuras: chapa oscurecida y tecla al 36 % de su color.
- El cursor es una linterna: abre un círculo de luz (150 px) sobre la chapa y la tecla, en el punto donde está. Ilumina a todos los botones cercanos, no solo al que tiene debajo.
- A menos de 110 px el botón despierta: los testigos encienden uno tras otro (1.6 s cada uno, con 0.7 s de desfase), el texto pasa de secundario a principal y la barra se llena en 2.4 s. Se apaga al alejarse más de 190 px (histéresis para que no parpadee).
- Con el cursor encima: la tecla sube y el botón se inclina hasta 8° por eje. Al presionar, la tecla se hunde y los testigos destellan una vez.

**Accesibilidad**
- El texto del botón siempre cumple AA: va sobre su placa oscura y no lo cubre la oscuridad (secundario sobre placa en reposo, principal al encender).
- Teclado: `:focus-visible` enciende el botón completo y quita la oscuridad.
- Táctil (`hover: none`): no hay linterna, así que los botones están siempre encendidos.
- `prefers-reduced-motion`: sin inclinación y sin transiciones; el encendido es inmediato.
- Un solo listener en el contenedor y un cálculo por frame; el brillo (glow) solo existe en los testigos encendidos.

## Botones 3D

- Una cara que flota sobre su propio canto (el canto es el color del botón mezclado con el fondo). Esquinas cortadas en dos vértices opuestos.
- Al pasar el cursor: la cara sube, el botón se inclina hacia el cursor (máximo 10° por eje) y un brillo recorre la cara siguiendo al cursor.
- Al presionar: la cara se hunde hasta casi tocar el canto. Con teclado, `:focus-visible` equivale a hover y lleva contorno visible.
- Solo `transform` y `opacity`. Con `prefers-reduced-motion`: sin inclinación ni transición; se conservan el cambio de altura y el foco.
- Son `<a>` o `<button>` reales; el efecto no cambia el tamaño del área táctil (≥ 44 px).

## Botones: iluminación (añadido 2026-11-26)

El cursor funciona como lámpara para todos los botones del hero, no solo para el que tiene debajo:

- **Cercanía**: desde 240 px, cada botón recibe luz en proporción a la distancia (`--near`, de 0 a 1).
- **Brillo especular**: una mancha de luz sobre la cara, en el punto hacia donde apunta el cursor.
- **Filo iluminado**: el borde de la cara que mira al cursor se enciende.
- **Canto**: el lado del canto que mira al cursor se aclara; el opuesto queda en sombra.
- Al presionar, el brillo baja. Con teclado, `:focus-visible` enciende el botón como si la luz estuviera encima.
- Un solo listener en el contenedor, limitado a un cálculo por frame. Son degradados sobre elementos pequeños; `qa` comprueba que no haya cambio de layout. Con `prefers-reduced-motion` no hay inclinación ni luz que siga al cursor.

## Fondo de asteroides (hero)

Pocos cuerpos con física (7 en escritorio, 4 en móvil; ver «Sistema solar de fondo») en estilo tinta y toon: material de dos tonos, contorno por casco invertido, una sola luz lateral. Sin bloom ni brillo, excepto el halo del Sol (ver «Halo del Sol» abajo). El cielo de fondo es el catálogo fijo descrito abajo.

**Física (es parte del mensaje del sitio, no decoración):**

- Traslación: el cursor es una masa puntual. `a = -μ (r - c) / (|r - c|² + ε²)^(3/2)`, con `μ = G·M`. Es la ley de Newton con suavizado de Plummer. Integrador: Verlet de velocidad, paso fijo de 1/120 s con acumulador.
- Rotación: cuerpo rígido libre. Ecuaciones de Euler `I·ω' = (I·ω) × ω` con los momentos principales de un elipsoide, integradas por punto medio; orientación con cuaterniones. La gravedad de una masa puntual no ejerce par sobre el cuerpo, así que cada asteroide conserva el giro que le da su estado inicial.
- Estado inicial: posiciones, velocidades y velocidades angulares aleatorias con **semilla fija** (reproducible en pruebas).
- Sin cursor (táctil, cursor fuera): movimiento rectilíneo uniforme.
- Concesiones declaradas en el código y en la ficha: suavizado `ε`, tope de rapidez y bordes que se envuelven. No hay gravedad entre asteroides ni colisiones.
- Lectura HUD con datos reales de la simulación: número de cuerpos, distancia del más cercano al cursor y su rapidez.

**Cráteres:** cada asteroide es una esfera deformada con 3 a 6 cráteres (cuenco con borde levantado). Las normales se calculan de la misma función de superficie, para que la sombra toon dibuje la media luna, y el suelo del cráter lleva un tono plano más oscuro. Mejora pendiente para el sitio: dibujar el suelo del cráter en el shader del material para que el borde quede nítido.

**Comprobación hecha en el prototipo** (cursor fijo, 20 s simulados): energía mecánica −1.3e-5 relativo, momento angular 4e-15, energía de rotación 3e-8.

**Parámetros del prototipo** (para que Jalil los afine): ver «Sistema solar de fondo»; alto del mundo `10 u`.

## Cielo estrellado con sucesos

Fondo fijo detrás de los asteroides. No es un campo de puntos aleatorio que se mueve: es un catálogo con semilla (150 estrellas en escritorio, 80 en móvil) que no cambia entre visitas.

- **Brillos**: más estrellas débiles que brillantes, como en el cielo real (el número crece como `10^(0.5·m)` con la magnitud). La mayoría blancas; algunas azuladas y unas pocas doradas, con los colores de la paleta.
- **Centelleo**: continuo y leve, más fuerte cerca del borde inferior (el horizonte), donde la luz atraviesa más aire. Nada parpadea más de 3 veces por segundo.
- **Estrellas variables**: cerca del 3 % cambia de brillo con período propio (sube rápido, baja lento).
- **Sucesos raros**: procesos de Poisson independientes. El intervalo medio en pantalla comprime la rareza real sin cambiar el orden: `T_pantalla = 20 s · (T_real / 8 min)^0.25`.

| Suceso | Rareza real (aprox., a simple vista) | Media en pantalla | Cómo se ve |
|---|---|---|---|
| Meteoro | 1 cada ~8 min | 20 s | Trazo fino de medio segundo |
| Satélite | 1 cada ~15 min tras el anochecer | 23 s | Punto que cruza despacio y se apaga al entrar en la sombra |
| Bólido | 1 cada ~200 h de observación | ~2 min | Trazo grueso y lento, en el color de acento |
| Cometa | ~1 al año | ~5 min | Cabeza y cola que apunta lejos del sol; dura ~50 s |
| Nova | ~1 cada año y medio | ~6 min | Una estrella se enciende y decae en medio minuto |
| Supernova | ~1 cada 300 años en la galaxia | ~22 min | Punto muy brillante que dura más de un minuto |

Las rarezas reales son órdenes de magnitud tomados de memoria; `arquitecto` debe confirmarlas con fuentes antes de mostrarlas en el sitio. **Actualizado 2026-11-28:** confirmadas y corregidas con fuentes en `docs/features/2026-11-28-hero-3d.md` (esa tabla prevalece). La lectura HUD nombra el último suceso y su rareza real.

- Sin bloom ni resplandor: los trazos son planos con degradado de opacidad.
- **Halo del Sol (2026-12-01, única excepción a «sin bloom»; decisión de Jalil).** La corona se dibuja por bandas en el shader, sin posproceso. Límites, verificados en `src/scene/hero.ts` (`HALO_*`, `fitHalo`):
  - Radio corto y caída rápida: alcance máximo 1.6 radios solares (corte k = rayos/r² ≥ 0.5).
  - Nunca sobre el texto ni la placa: si el borde del halo queda a menos de 16 px de `.hero__plate`, se encoge; si ni así cabe (el disco ya toca la placa), queda solo el disco con sus llamaradas. Se recalcula al redimensionar y cuando la placa cambia de alto.
  - No baja el AA de la placa: medido con el halo encendido sobre su píxel más claro (`#ffe9a3`) bajo el vidrio al 86 %: texto 10.4:1, acento 5.2:1, primary 6.2:1, text-2 4.8:1.
  - `prefers-reduced-motion`: la escena no carga (se queda el póster); si la preferencia cambia con la escena abierta, el halo deja de pulsar y el Sol se congela.
  - Pantallas < 640 px: alcance 1.4 radios (uScale 1.5) para que no compita con el nombre.
  - Excepción (2026-12-11, tormentas solares): durante una eyección de masa coronal la burbuja puede salir del halo, hasta 2.0 radios (1.8 en móvil) y nunca a menos de 16 px de la placa (`uCmeMax` en `fitHalo`); se desvanece antes de ese borde.
- Con `prefers-reduced-motion` el cielo es una imagen fija sin sucesos. En modo `?still=1` los sucesos están apagados para que las capturas sean deterministas.
- Para pruebas: `fire(id)` dispara un suceso a mano.

## Sistema solar de fondo (añadido 2026-11-26; sustituye al campo libre de asteroides)

El hero es una vista del sistema solar desde dentro del cinturón de asteroides, en estilo caricatura de ciencia ficción. Prototipo: diseño «Inicio UNSC» de Paleta Studio.

**Cámara y capas**
- Cámara en el cinturón (2.7 UA), algo por encima del plano, mirando al Sol; el Sol queda a la derecha, lejos del texto.
- Tres capas: cielo (estrellas y sucesos), sistema solar en perspectiva, y plano de interacción en primer plano.
- Vista desde el sur de la eclíptica: todo gira en sentido horario, planetas y asteroides.

**Reloj y movimientos**
- 1 día terrestre = 60 s. Años y días de cada planeta con sus valores reales bajo ese reloj (Tierra: gira en 60 s, año de 6 h 5 min; Mercurio: año de 88 min; Júpiter: gira en 25 s, año de 72 h; Venus y Urano giran al revés).
- Posiciones iniciales: longitudes medias reales para la fecha de hoy; la lectura HUD muestra la fecha simulada.
- Todos los planetas en un mismo plano, órbitas circulares. Al orbitar se acercan y se alejan de la cámara.
- Encuadre (2026-11-30, reemplaza «exteriores solo al otro lado del Sol»): la cámara se gira sobre su órbita en el cinturón, sin cambiar radio ni FOV, para dejar a Júpiter a la izquierda del Sol. Tope: 90 % de la elongación máxima visible; si así su borde queda a menos de un radio suyo (px de pantalla) de la placa del texto, se acerca al Sol hasta cumplirlo. Se calcula al cargar y al redimensionar, en la escena y en el póster. La fase es la física: sin α = (r_cam / r_J) · sin ε (16:10: ε ≈ 34°, ~4 % de sombra; 16:9: ε ≈ 46°, ~7 %; 3:2 y móvil: casi llena). La luz no se toca.

**Alejamiento con el scroll (2026-12-04, decisión de Jalil)**
- Al cargar, el encuadre es el de arriba y no cambia nada hasta que el usuario hace scroll.
- El scroll sobre el hero mueve la cámara de forma continua (scrub, `p ∈ [0, 1]`; sin snap ni scroll-jacking). Se queda en la longitud del encuadre de Júpiter y se aleja del Sol en escala logarítmica, `ρ(p) = ρ0·(ρ1/ρ0)^p`, desde el cinturón (2.7 UA) hasta más allá de Neptuno. La elevación sobre la eclíptica sube de ~14° a ~24° (34° en pantallas verticales, donde el ancho limita y sobra alto). El punto de mira pasa del encuadre inicial al Sol. `ρ1` es el menor radio en el que la órbita de Neptuno y el Sol caben en el 84 % del área visible. Al subir, el recorrido se revierte; se puede interrumpir en cualquier punto. FOV fijo en 38.
- Las rocas con física se desvanecen en `p` 0.04–0.22 y su simulación se detiene cuando ya no se ven. El cinturón lejano se cambia por un anillo de polvo tenue y estático, sin física.
- Las órbitas son trazos HUD finos. Las etiquetas con el nombre de cada planeta (5 idiomas, mono en versalitas) aparecen en `p` 0.35–0.6, cuando el texto ya se fue. Tienen un marcador de tamaño fijo en px y una línea guía si la etiqueta se aparta.
- El texto del hero sube con el scroll y se desvanece antes de que aparezcan los planetas exteriores.
- Luz: el toon usa la dirección hacia el Sol, sin caída 1/r². Los exteriores se ven con la misma exposición que los interiores y la fase es la geométrica real (Sol–planeta–cámara). No se aplica ninguna exposición extra.
- `prefers-reduced-motion`: sin alejamiento ni rocas; queda el encuadre inicial fijo y no se reserva espacio extra de scroll. Sin WebGL, el póster muestra los 8 planetas con el mismo scroll.

**Vista fija (reduced-motion, 2026-12-04, decisión de Jalil)**: es la misma escena congelada en la vista de los 8 planetas, centrada en el área libre de texto. Nunca vuelve al póster de las primeras versiones; el póster queda solo sin WebGL.

**Fuera de escala, declarado**
- Distancias comprimidas `r = 6·UA^0.55`; tamaños `R = 0.14·R_Tierra^0.55` con el Sol en 1.1 (la Tierra mide un octavo del Sol).
- El cinturón va ~370 veces más rápido que el reloj planetario; a su ritmo real tardaría 27 h en dar la vuelta y se vería quieto.

**Planetas: una paleta por planeta** (color iluminado; la sombra se deriva con el tono corrido hacia el violeta)

| Planeta | Colores | Rasgo |
|---|---|---|
| Mercurio | `#B9B2A6` `#8F877C` | moteado |
| Venus | `#E9C46A` `#F3DDA0` `#D9A44E` | bandas suaves |
| Tierra | `#3A86C8` `#5FAF6B` `#F2F4F0` | océano, continentes, casquetes |
| Marte | `#D0603A` `#9E4630` `#F3E9DC` | manchas oscuras y casquetes |
| Júpiter | `#E3B98A` `#F2E3C6` `#B9764F` + mancha `#C8483A` | bandas |
| Saturno | `#E8D08A` `#F1E2B0` `#CBAA6A`, anillos `#D9C79A` `#A89270` | bandas y anillos |
| Urano | `#9ADBD9` `#B8E8E2` | liso, eje acostado |
| Neptuno | `#4F6FE0` `#7FA0F0` `#4660C8` + mancha `#2A2F6E` | bandas |
| Sol | `#FFC83D`, manchas `#F08A24`, borde `#FF9B2E` | gira cada 25.4 días |

`disenador` las pasa a tokens de escena. Toda la luz viene del Sol: los planetas interiores muestran fases.

**Cinturón y engaño visual**
- Cinturón lejano: 220 rocas (120 en móvil) en órbitas keplerianas fijadas de antemano, sin física y sin respuesta al cursor.
- Las que se acercan a la cámara se encogen hasta desaparecer entre 6 y 4.4 unidades de distancia.
- Plano de interacción: 7 rocas pequeñas (4 en móvil) con la física descrita arriba. Son las únicas que sienten el cursor. Cada una tiene un carril: entra por la derecha, cruza a la izquierda, y más abajo en pantalla significa más cerca, más grande y más rápida. Si sale de la pantalla vuelve a entrar en su carril; así el cinturón recupera su forma sin fuerzas inventadas.
- Parámetros del prototipo: `μ = 6`, `ε = 0.35`, `v_max = 5`.

## Reglas contra el aspecto genérico

- Cada elemento de interfaz tipo HUD muestra un dato real (simulación, proyecto, sitio).
- Un solo momento de movimiento orquestado por página; el glow solo en el elemento activo.
- Prohibido: degradados morado/índigo, glassmorphism, emojis como iconos, hero centrado con tres tarjetas, bloom (salvo el halo del Sol), partículas moradas, radios y sombras uniformes.
- Texto sobre el fondo animado siempre con una placa sólida debajo.
