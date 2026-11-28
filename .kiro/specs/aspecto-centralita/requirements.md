# Documento de requisitos: aspecto-centralita

## Introducción

Esta spec da a la interfaz de `tablero-cable` el aspecto y el sonido de una centralita manual de 1929. Añade solo una capa visual y sonora sobre las props, las clases y `onSonido` de ese tablero. No cambia su comportamiento, su estado ni sus eventos, y respeta `.kiro/steering/contrato-tablero.md`.

Fuente de diseño: Figma "Centralita — UI" y `.kiro/steering/estilo-1929.md`. Si chocan, manda Figma y se avisa.

## Glosario

- **Tablero**: componente de `tablero-cable` que recibe `EstadoTablero` y emite `onEnchufar`, `onDesenchufar` y `onSonido`.
- **Capa_Visual**: conjunto de piezas de `components/visual/` y de estilos que dibujan el Tablero.
- **Motor_Sonido**: módulo de Web Audio que carga y reproduce los archivos de `public/sonidos/`.
- **Party**: sala de voz representada por una clavija.
- **Abonado**: persona conectada.
- **Cable_Propio**: el cable del abonado local.
- **Lámpara**: indicador de una party. Estados: `apagada`, `encendida`, `hablando`.
- **Piloto**: luz pequeña bajo la lámpara, una por abonado conectado.
- **Escena**: lienzo de diseño de 1280×800 px que contiene cabecera, panel y repisa.
- **Movimiento_Reducido**: preferencia `prefers-reduced-motion: reduce` del usuario.
- **Primer_Gesto**: primer `pointerdown` o `keydown` del usuario en la página.

## Requisitos

### Requisito 1: Tokens de diseño

**Historia de usuario:** Como desarrollador, quiero que todos los valores de aspecto salgan de `styles/tokens.css`, para cambiar el diseño en un solo sitio.

#### Criterios de aceptación

1. El sistema deberá definir en `styles/tokens.css` los colores `--madera-oscura`, `--madera-media`, `--laton-base`, `--laton-claro`, `--laton-oscuro`, `--luz-ambar`, `--luz-apagada`, `--papel`, `--tinta`, `--texto-suave`, `--cable-granate`, `--cable-verde`, `--cable-azul` y `--cable-mostaza`, con los valores de `estilo-1929.md`.
2. El sistema deberá definir en `styles/tokens.css` las tres familias tipográficas (títulos, tarjeta y texto), los espaciados, el radio de 6 px, las medidas de la Escena y las sombras.
3. El sistema deberá definir en `styles/tokens.css` los tonos oscuro y brillo de cada uno de los cuatro colores de cable.
4. SI un componente necesita un valor de aspecto que no existe como token, ENTONCES el desarrollador deberá añadir el token a `styles/tokens.css` y a `estilo-1929.md` en lugar de escribir el valor en el componente.
5. Los componentes de `components/` y `components/visual/` no deberán contener colores hexadecimales, tamaños de fuente ni sombras escritos a mano.
6. DONDE existan tokens provisionales anteriores (`--color-nogal`, `--color-laton`, `--color-ambar`, `--color-cable-*`), el sistema deberá mantenerlos como alias de los tokens nuevos hasta que ningún componente los use.
7. El sistema deberá cargar Playfair Display, Special Elite e IBM Plex Sans con `next/font`.

### Requisito 2: Contrato intacto

**Historia de usuario:** Como miembro de las otras dos specs, quiero que el aspecto no cambie el contrato, para no tener que rehacer mi parte.

#### Criterios de aceptación

1. El sistema no deberá modificar `lib/tipos.ts`.
2. El sistema no deberá cambiar los eventos que emite el Tablero ni su orden, ni la forma en que calcula `lineaActual`, la captura del arrastre o la simulación de `lib/cuerda.ts`.
3. La Capa_Visual deberá obtener la lámpara y los pilotos de cada línea solo a partir de `EstadoTablero`, mediante `lamparaDeLinea` y `pilotosDeLinea`.
4. SI se elimina la Capa_Visual y se restauran los componentes anteriores, ENTONCES las pruebas de `lib/` de `tablero-cable` deberán seguir pasando sin cambios.
5. Las piezas de `components/visual/` no deberán importar de `lib/` nada distinto de tipos y de `lib/geometriaCable.ts`.

### Requisito 3: Panel y distribución

**Historia de usuario:** Como espectador de la demo, quiero ver un panel de madera con las seis parties repartidas, para reconocer una centralita de época.

#### Criterios de aceptación

1. La Capa_Visual deberá dibujar el panel con moldura de madera, marco interior de latón fino y cuatro tornillos en las esquinas.
2. El sistema deberá repartir las seis parties en 2 filas de 3 por todo el panel, según `fila` y `columna` de `config/lineas.ts`.
3. En cada party, el sistema deberá apilar de arriba abajo: placa con el nombre, lámpara, pilotos y clavija con disco de número.
4. El sistema deberá mostrar en cada placa de latón el `nombre` de la línea correspondiente de `config/lineas.ts`.
5. SI el nombre de una línea tiene hasta 24 caracteres, ENTONCES la placa deberá mostrarlo completo sin salirse de ella.
6. La Capa_Visual deberá dibujar una repisa de cuero bajo el panel, con una barra de latón y un pasacables por el que entra el Cable_Propio.
7. El sistema no deberá añadir menús, listas de salas, contadores de abonados ni texto de estado fuera de los que ya recoge el diseño.
8. DONDE el desarrollador decida incluir el reloj de la cabecera, el reloj deberá ser decorativo y estar oculto a los lectores de pantalla.

### Requisito 4: Lámparas y pilotos

**Historia de usuario:** Como abonado, quiero leer el estado de cada party en su lámpara y sus pilotos, para saber dónde hay gente.

#### Criterios de aceptación

1. MIENTRAS una línea no tenga abonados, la lámpara deberá mostrarse `apagada`, con cristal oscuro, sin brillo y sin halo.
2. MIENTRAS una línea tenga abonados y nadie hable, la lámpara deberá mostrarse `encendida`, en ámbar y con brillo interior.
3. MIENTRAS alguien hable en una línea, la lámpara deberá mostrarse `hablando`, con brillo, anillo de halo exterior y parpadeo suave.
4. El sistema deberá distinguir los tres estados de lámpara por forma o textura además de por color.
5. El sistema deberá mostrar un piloto por cada abonado conectado a la línea, hasta el máximo de pilotos configurado.
6. El sistema deberá distinguir un piloto encendido de uno libre por relleno (disco relleno frente a contorno hueco), además de por color.
7. CUANDO cambie `EstadoTablero`, la Capa_Visual deberá reflejar el nuevo estado de lámpara y pilotos en menos de 100 ms.

### Requisito 5: Pilotos de los demás abonados

**Historia de usuario:** Como abonado, quiero ver a los demás solo por pilotos y lámparas, para que el tablero no se llene de cables.

#### Criterios de aceptación

1. La Capa_Visual deberá dibujar un único cable: el Cable_Propio.
2. El sistema no deberá dibujar cables de otros abonados.
3. CUANDO otro abonado entre en una línea o salga de ella, el número de pilotos encendidos de esa línea deberá cambiar en consecuencia.

### Requisito 6: Clavija

**Historia de usuario:** Como abonado, quiero que la clavija se vea y se sienta como una pieza real, para saber dónde soltar el cable.

#### Criterios de aceptación

1. El sistema deberá dibujar la clavija en tres variantes: `normal`, `foco` y `enchufada`.
2. MIENTRAS la clavija tenga el foco de teclado, el sistema deberá mostrar la variante `foco` con un anillo de latón claro visible.
3. MIENTRAS el Cable_Propio esté enchufado en una línea, el sistema deberá mostrar la variante `enchufada` en la clavija de esa línea.
4. CUANDO el Cable_Propio encaje en una clavija, el sistema deberá reproducir una animación de rebote de unos 280 ms.
5. El sistema deberá dibujar el disco de latón con el número de línea a la izquierda de cada clavija.
6. En reposo, el sistema deberá dibujar la clavija macho del Cable_Propio de pie en el pasacables de la repisa, con un halo suave.

### Requisito 7: Cable trenzado y sombra 2,5D

**Historia de usuario:** Como espectador, quiero que el cordón parezca un objeto físico delante del panel, para dar sensación de profundidad.

#### Criterios de aceptación

1. La Capa_Visual deberá dibujar el Cable_Propio con el recorrido `puntos` que entrega `lib/cuerda.ts`, sin modificarlo.
2. El sistema deberá dibujar el cable en capas: borde, cuerpo, relieve, brillo y trenzado discontinuo, con los tonos del color de cable del abonado.
3. El sistema deberá ofrecer cuatro colores de cable: granate, verde, azul y mostaza.
4. El sistema deberá dibujar dos sombras: una de contacto pegada cerca de las clavijas y una lejana que se separa y se difumina hacia abajo.
5. El sistema deberá separar la sombra lejana del cable en proporción a su distancia a la recta entre sus extremos, de modo que la separación sea máxima donde el cable cuelga más y nula en los extremos.
6. La sombra deberá desplazarse hacia abajo y a la derecha, según la luz única de arriba a la izquierda.
7. La Capa_Visual deberá dibujar el cable por delante del panel y por detrás de las placas.
8. SI `puntos` está vacío o tiene un solo punto, ENTONCES el sistema no deberá dibujar el cable ni lanzar errores.
9. El sistema no deberá usar librerías de física ni de animación de cuerda.

### Requisito 8: Tarjeta de abonado

**Historia de usuario:** Como abonado, quiero rellenar mi nombre en una tarjeta de época, para entrar con identidad sin registro.

#### Criterios de aceptación

1. La Capa_Visual deberá dibujar la tarjeta de abonado como una tarjeta de papel sobre un marco de cuero, con el nombre escrito en Special Elite.
2. La tarjeta deberá mostrar el campo "Nombre del abonado" con línea de puntos, una muestra del color de cable asignado, el botón de latón de confirmación y el pie "Sin registro: tu nombre solo dura esta sesión."
3. La tarjeta deberá mantener el comportamiento actual: `alConfirmar(nombre)` con el nombre sin espacios sobrantes, longitud máxima de 30 caracteres y sin enviar un nombre vacío.
4. La tarjeta deberá tener una etiqueta asociada al campo y foco inicial en el campo.

### Requisito 9: Animaciones y movimiento reducido

**Historia de usuario:** Como usuario sensible al movimiento, quiero poder quitar las animaciones, para usar la aplicación con comodidad.

#### Criterios de aceptación

1. MIENTRAS una lámpara esté en estado `hablando`, el sistema deberá hacer parpadear su halo con un ciclo suave.
2. MIENTRAS el Cable_Propio esté en reposo, el sistema deberá aplicarle un balanceo suave de unos pocos píxeles.
3. El balanceo no deberá modificar `puntos` ni la simulación de `lib/cuerda.ts`.
4. MIENTRAS el Movimiento_Reducido esté activo, el sistema no deberá mostrar el parpadeo, el balanceo ni el rebote.
5. MIENTRAS el Movimiento_Reducido esté activo, la lámpara `hablando` deberá mostrarse fija y conservar el anillo de halo que la distingue de `encendida`.
6. SI el navegador no permite leer `prefers-reduced-motion`, ENTONCES el sistema deberá usar las animaciones normales.

### Requisito 10: Sonido de acciones

**Historia de usuario:** Como abonado, quiero oír el clic de la clavija al instante, para que el tablero se sienta físico.

#### Criterios de aceptación

1. El sistema deberá reproducir los sonidos con Web Audio a partir de los archivos de `public/sonidos/`: `enchufar.mp3`, `desenchufar.mp3`, `conexion.mp3`, `timbre.mp3` y `ambiente.mp3`.
2. Al cargar la página, el sistema deberá descargar y decodificar los cinco archivos antes de que se necesiten.
3. CUANDO el Tablero emita `onSonido("enchufar")`, el sistema deberá reproducir `enchufar.mp3`.
4. CUANDO el Tablero emita `onSonido("desenchufar")`, el sistema deberá reproducir `desenchufar.mp3`.
5. CUANDO el Tablero emita `onSonido("rebote")`, el sistema deberá reproducir `desenchufar.mp3` más grave y con menos volumen.
6. CUANDO el código reciba una llamada de reproducción con el sonido ya cargado, el sistema deberá iniciar la reproducción en menos de 50 ms (medido entre la llamada y `start()`).
7. CUANDO el Abonado propio aparezca en `EstadoTablero` en una línea donde antes no estaba, el sistema deberá reproducir `conexion.mp3`.
8. CUANDO aparezca en `EstadoTablero` un Abonado distinto del propio en la línea del Abonado propio, el sistema deberá reproducir `timbre.mp3`.
9. CUANDO el Abonado propio entre en una línea que ya tiene gente, el sistema no deberá reproducir `timbre.mp3` por los abonados que ya estaban.
10. SI un archivo de sonido falta o no se puede decodificar, ENTONCES el sistema deberá omitir ese sonido sin lanzar errores y sin retrasar la interfaz.
11. SI el navegador no ofrece Web Audio, ENTONCES el sistema deberá funcionar en silencio.
12. El sistema no deberá modificar `EventosTablero` ni `MensajeCentralita`. Los sonidos `conexion` y `timbre` se deducirán de la diferencia entre estados de `EstadoTablero`.
13. Los componentes de `components/` no deberán reproducir audio directamente.

### Requisito 11: Sonido ambiente

**Historia de usuario:** Como abonado, quiero un murmullo de fondo que pueda apagar, para sentir la sala sin que moleste.

#### Criterios de aceptación

1. MIENTRAS no haya ocurrido el Primer_Gesto, el sistema no deberá reproducir `ambiente.mp3`.
2. CUANDO ocurra el Primer_Gesto y el usuario no haya apagado el ambiente, el sistema deberá iniciar `ambiente.mp3` en bucle con un fundido de entrada.
3. El sistema deberá reproducir el ambiente a un volumen muy bajo, por defecto una ganancia de 0,05.
4. El sistema deberá ofrecer un botón en la repisa con `role="switch"`, `aria-checked` y etiqueta accesible "Sonido ambiente" para apagar y encender el ambiente.
5. CUANDO el usuario apague el ambiente, el sistema deberá silenciarlo sin afectar a los sonidos de acción.
6. SI el usuario apaga el ambiente antes del Primer_Gesto efectivo de reproducción, ENTONCES el sistema deberá respetar esa elección y no iniciarlo.
7. El sistema no deberá guardar la elección del ambiente en una base de datos.

### Requisito 12: Accesibilidad

**Historia de usuario:** Como usuario de teclado o con baja visión, quiero un tablero que pueda usar y leer, para participar igual que los demás.

#### Criterios de aceptación

1. MIENTRAS un elemento interactivo tenga el foco de teclado, el sistema deberá mostrar un anillo de latón claro de al menos 3 px, con contraste de al menos 3:1 frente al fondo.
2. El sistema no deberá eliminar el contorno de foco sin sustituirlo por el anillo de latón.
3. El sistema deberá mantener un contraste de al menos 4,5:1 en el texto de las placas, de la tarjeta de abonado y de los demás textos normales, y de 3:1 en texto grande.
4. El sistema deberá mantener en cada clavija el `aria-label` de `tablero-cable` con el nombre de la sala y el número de abonados.
5. El sistema no deberá depender solo del color para indicar el estado de las lámparas ni de los pilotos (ver 4.4 y 4.6).
6. El sistema deberá mantener la operación con teclado de `tablero-cable`: Tab, Enter, Espacio y Escape.
7. El sistema deberá ocultar a los lectores de pantalla los elementos puramente decorativos (tornillos, sombras, trenzado, reloj).

### Requisito 13: Maquetación en escritorio

**Historia de usuario:** Como responsable de la demo, quiero que la escena se vea bien a 1280 px y a 1920 px, para grabarla en pantalla de escritorio.

#### Criterios de aceptación

1. El sistema deberá dibujar la Escena sobre un lienzo de diseño de 1280×800 y escalarlo con CSS para que quepa en la ventana sin deformarlo.
2. El sistema deberá centrar la Escena y rellenar el espacio sobrante con el color de fondo de la escena.
3. CUANDO la ventana mida 1280×720, el sistema deberá mostrar la Escena completa sin barras de desplazamiento.
4. CUANDO la ventana mida 1920×1080, el sistema deberá mostrar la Escena completa sin barras de desplazamiento y a un tamaño mayor que a 1280 px.
5. El sistema deberá contener panel, clavijas, cable y repisa en un único SVG, de forma que las coordenadas del arrastre sean las mismas en cualquier escala.
6. El sistema no deberá cambiar el tamaño de la tipografía según el ancho de la ventana.

### Requisito 14: Restricciones de estilo

**Historia de usuario:** Como diseñador, quiero que el resultado no caiga en el aspecto genérico, para conservar el carácter de época.

#### Criterios de aceptación

1. La Capa_Visual deberá usar una única fuente de luz, arriba a la izquierda, con brillos arriba-izquierda y sombras abajo-derecha.
2. La Capa_Visual deberá aplicar grano o ruido solo a madera, cuero y papel, y dibujar el latón liso con degradado.
3. La Capa_Visual deberá usar esquinas redondeadas de 6 px.
4. La Capa_Visual no deberá usar degradados morados, efecto de cristal esmerilado, emojis, sombras de tarjeta tipo SaaS ni sellos o textos decorativos tipo "EN SERVICIO".
5. La Capa_Visual no deberá usar Inter, Roboto ni fuentes del sistema a la vista.
6. El SVG del tablero y del cable deberá escribirse a mano, sin librerías de dibujo ni de animación.
