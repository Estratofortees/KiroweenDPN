# Documento de diseño: aspecto-centralita

## Resumen

Esta spec añade la capa visual y sonora sobre la spec `tablero-cable`. No cambia el comportamiento, el estado ni los eventos. Cumple `.kiro/steering/contrato-tablero.md`: el tablero recibe `EstadoTablero` y emite `onEnchufar`, `onDesenchufar` y `onSonido`. Aquí solo se leen esas props y esos eventos.

Fuentes de diseño leídas:

- Figma "Centralita — UI" (`hMGWuVY4NIu6Jkx1GBGhzm`), pantalla 3 "Tablero en uso" (`19:409`, 1280×800), vista como captura.
- El inventario de Figma de `.kiro/steering/estilo-1929.md`, que ya recoge las pantallas 1 y 2 y los componentes.
- `get_variable_defs` devuelve vacío para ese nodo, como ya anotaba el inventario. Los valores de color salen de `estilo-1929.md`. Las sombras, los espaciados y las medidas finas hay que medirlos en Figma en la tarea 1.

Estado de dependencias: `tablero-cable` tiene hechas las tareas 1 y 2 (lógica en `lib/`). Las tareas 5 a 7 (componentes, orquestación, `app/page.tsx`) siguen pendientes. Por eso las piezas visuales se construyen primero aisladas, solo con props, y se conectan al final.

## Decisiones ya tomadas (no se tocan)

1. Cada abonado ve solo su cable. Los demás se ven por pilotos bajo la lámpara, uno por persona.
2. Estética 2,5D: el cordón cuelga por delante del panel y su sombra se separa de la madera donde más cuelga.
3. Seis parties en 2 filas de 3, con los nombres de `config/lineas.ts` en placas de latón. El cable nunca tapa el título de una sala.
4. El cable cae por su peso. No hace falta un pasillo libre entre columnas.

## Conflictos y puntos abiertos

Cada punto tiene una decisión por defecto para poder avanzar. Corrígela en la revisión si no te vale.

| # | Conflicto | Decisión por defecto |
|---|---|---|
| A | **Foco.** Pides foco de teclado en latón. `estilo-1929.md` y la variante `foco` de Figma dicen anillo ámbar. | Latón claro (`--laton-claro`), como pides. El ámbar es el color de la lámpara y se confundiría con su estado. Se actualiza `estilo-1929.md`. |
| B | **Cable.** Tu decisión dice que cae por su peso. `estilo-1929.md` dice "tenso, casi recto, nunca en comba". En Figma es una diagonal larga con curva ligera. | Se dibuja lo que entrega `lib/cuerda.ts` en `puntos`. Esta spec no toca la simulación. La sombra se calcula sobre esos puntos. Si el cable queda muy recto, la sombra apenas se separa. Si quieres más caída, hay que ajustar `cuerda.ts`, que es de `tablero-cable`. |
| C | **Texto de estado.** Figma tiene contadores en la cabecera, "3 abonados" bajo cada placa, lista de nombres y llave de micrófono. `product.md` dice que el estado se lee en lámparas y cables. | No se implementan los contadores, la lista de nombres ni la llave de micrófono. El micrófono no tiene evento en el contrato. El texto de ocupación bajo la placa tampoco se dibuja, pero va en el `aria-label`. Sí se implementan el reloj (decorativo, opcional, última tarea) y la tarjeta mini de la repisa. |
| D | **Pilotos.** Dices "uno por persona". `tablero-cable` limita a `min(n, 4)` y Figma dibuja 4. La capacidad es 8 y la demo llega a 5. | `PilotoAbonado` acepta un máximo configurable. Por defecto se usan 4 pilotos, como `tablero-cable`. Subir a 8 exige cambiar el requisito 6.4 y la propiedad 7 de esa spec. Lo recomiendo, porque con 5 personas el cuarto piloto ya no cuenta bien. |
| E | **Sonidos del contrato.** `onSonido` solo admite `enchufar`, `desenchufar` y `rebote`. Tú pides también `conexion`, `timbre` y `ambiente`. | No se amplía el contrato. `conexion` y `timbre` se deducen comparando `EstadoTablero` anterior y nuevo (ver Sonido). `ambiente` es independiente. `rebote` no tiene archivo propio, así que reutiliza `desenchufar.mp3` más grave y más suave (ver Sonido). |
| F | **Archivos de audio.** `public/sonidos/` no existe. | Hay que aportar los 5 `.mp3`. Mientras no estén, el motor ignora los que falten sin errores. |
| G | **Nombres de las salas.** Figma usa "Gran Vía 28", "Radio de galena", "Verbena". `config/lineas.ts` usa "Línea de Gran Vía", "Radio galena", "Sobremesa". | Mandan los nombres de `config/lineas.ts`, como indicas. Las placas deben aceptar nombres de hasta ~20 caracteres sin romper el diseño. |
| H | **Colores de cable.** `config/lineas.ts` tiene verde `#2f5233`. `estilo-1929.md` tiene `--cable-verde: #2F5D3A`. | Manda `estilo-1929.md` (token). `COLORES_CABLE` deberá leer los tokens en lugar de hex sueltos. Es un cambio mínimo en `config/lineas.ts`. |
| I | **Geometría.** El prototipo usa un SVG de 1280×720 y rejilla 240 + col·400. Figma es 1280×800, con cabecera y repisa. | Se alinea la geometría de `Tablero.tsx`/`centroClavija` con Figma (tarea 12). Es un cambio de constantes, sin tocar comportamiento. Avisar al dueño de `tablero-cable`. |

## Tokens

Todo vive en `styles/tokens.css`. Los componentes solo usan `var(--…)`. El tokens.css actual es provisional (`--color-nogal`, etc.). Se sustituye por los nombres de `estilo-1929.md`, y los nombres provisionales quedan como alias hasta que `tablero-cable` migre sus componentes.

### Colores (ya definidos en `estilo-1929.md`)

`--madera-oscura #2B1D14`, `--madera-media #4A3222`, `--laton-base #B0843A`, `--laton-claro #D8B46C`, `--laton-oscuro #7A5A24`, `--luz-ambar #F2B440`, `--luz-apagada #22170F`, `--papel #F3EAD8`, `--tinta #1F1B16`, `--texto-suave #D9CCB4`, `--cable-granate #7A2230`, `--cable-verde #2F5D3A`, `--cable-azul #1F3A5F`, `--cable-mostaza #C9A227`.

Alias provisionales: `--color-nogal → --madera-oscura`, `--color-laton → --laton-base`, `--color-ambar → --luz-ambar`, `--color-cable-* → --cable-*`.

### Tokens que faltan (se añaden a `tokens.css` y a `estilo-1929.md`)

Valores marcados con ⚑ se miden en Figma en la tarea 1. Los demás ya constan en el steering.

| Grupo | Tokens |
|---|---|
| Cable, tonos | `--cable-granate-oscuro #5E1823` y `--cable-granate-brillo #8C2C3B` (del steering). ⚑ Equivalentes oscuro y brillo de verde, azul y mostaza. |
| Cable, trazo | `--cable-ancho-borde 7px`, `--cable-ancho-cuerpo 5.2px`, `--cable-ancho-relieve 3px`, `--cable-ancho-brillo 1.2px`, `--cable-trenzado "0.9 1.9"` |
| Fondo y cuero | ⚑ `--fondo-escena`, `--cuero`, `--cuero-pespunte`, `--madera-veta` (opacidad del grano) |
| Luz | ⚑ `--luz-halo` (ámbar con transparencia), `--luz-halo-radio` |
| Foco | `--foco-anillo: var(--laton-claro)`, `--foco-grosor`, `--foco-separacion` |
| Tipografía | `--fuente-titulo` (Playfair Display), `--fuente-tarjeta` (Special Elite), `--fuente-texto` (IBM Plex Sans). ⚑ Tamaños: Título/Grande, Título/Placa, Título/Cursiva, Texto/Cuerpo, Texto/Etiqueta. Se cargan con `next/font` y se exponen como variables CSS. |
| Espaciados | `--espacio-1 4px`, `-2 8px`, `-3 12px`, `-4 16px`, `-6 24px`, `-8 32px` y ⚑ los de la rejilla (separación de placa, lámpara, pilotos y clavija) |
| Radios | `--radio-pieza 6px` (steering). `--radio-redondo 50%` |
| Medidas | `--ancho-escena 1280px`, `--alto-escena 800px`. ⚑ lámpara 32, clavija 40, placa 156×34, puesto 156×168, pilotos 39×6 (inventario de Figma) |
| Sombras | `--sombra-pieza` (placa, abajo-derecha), `--sombra-panel`, `--sombra-cable-contacto`, `--sombra-cable-lejana`. ⚑ Desenfoque, desplazamiento y opacidad de cada una. La luz es única, arriba a la izquierda. |
| Movimiento | `--duracion-parpadeo 1.2s`, `--duracion-rebote 280ms`, `--duracion-balanceo 5s`, `--amplitud-balanceo 1.5px`. Valores iniciales míos, a ajustar a ojo. |

## Jerarquía de componentes

Las piezas de `components/visual/` solo dibujan. Reciben props y no tienen estado de red ni lógica de arrastre. Los componentes de `components/` (de `tablero-cable`) mantienen el comportamiento y las usan.

Para evitar choques de nombre, los componentes de comportamiento importan las visuales con alias (`import LamparaVisual from "./visual/Lampara"`).

```
app/page.tsx
├─ ProveedorSonido            (components/ProveedorSonido.tsx, comportamiento nuevo)
│   └─ usa lib/sonidoMotor + lib/sonidoEventos
├─ TarjetaAbonado             (comportamiento: formulario)
│   └─ visual/TarjetaAbonado  (papel, Special Elite, marco de cuero)
└─ Escena                     (diseño 1280×800 escalado a la ventana)
    ├─ Cabecera               (visual/PlacaLaton "CENTRALITA" + subtítulo; reloj opcional)
    └─ Tablero                (components/Tablero.tsx, <svg viewBox 1280×800>)
        ├─ visual/PanelMadera         (moldura, marco de latón, 4 tornillos)
        ├─ visual/Repisa              (cuero, barra de latón, pasacables, tarjeta mini, interruptor de ambiente)
        ├─ Clavija ×6                 (comportamiento: foco, aria, teclado)
        │   ├─ visual/PlacaLaton      (nombre de la sala)
        │   ├─ Lampara                (comportamiento mínimo) → visual/Lampara
        │   ├─ visual/PilotoAbonado   (0 a N luces pequeñas)
        │   └─ visual/Clavija         (toma con disco de número; normal | foco | enchufada)
        ├─ Cable                      (comportamiento) → visual/CableTrenzado (+ sombra 2,5D)
        └─ clavija macho (extremo)    (visual/Clavija variante macho, arrastrable desde Tablero)
```

`visual/Repisa` no estaba en tu lista. La añado porque Figma la pone en la pantalla y aloja el pasacables, la tarjeta mini y el botón de ambiente. Se puede tratar como parte de `PanelMadera` si prefieres no añadir piezas.

### Cómo se conecta cada pieza visual

| Pieza visual | La usa | Datos que recibe | Origen del dato |
|---|---|---|---|
| `PanelMadera` | `Tablero` | tamaño | constantes de escena |
| `PlacaLaton` | `Clavija` y cabecera | `texto` | `linea.nombre` (de `config/lineas.ts`) |
| `Lampara` | `components/Lampara` | `estado: "apagada" \| "encendida" \| "hablando"` | `lamparaDeLinea(estado.lineas[id])` de `lib/estado.ts` |
| `PilotoAbonado` | `Clavija` | `cantidad`, `maximo` | `pilotosDeLinea(...)` de `lib/estado.ts` |
| `Clavija` | `components/Clavija` | `variante: "normal" \| "foco" \| "enchufada"`, `numero` | foco: `:focus-visible` del grupo. enchufada: `lineaActual === linea.id`, derivada de `estado`. |
| `CableTrenzado` | `components/Cable` | `puntos`, `color`, `reducido` | `puntos` de `lib/cuerda.ts`. `color` de `Abonado.colorCable`. |
| `TarjetaAbonado` | `components/TarjetaAbonado` | `valor`, `onChange`, `colorCable`, `onSubmit` | estado del formulario existente. `alConfirmar` no cambia. |

Reglas de la integración:

- Los visuales no importan nada de `lib/` salvo tipos y `lib/geometriaCable.ts` (puro, ver abajo).
- `Clavija.tsx` conserva `role="button"`, `tabIndex`, `aria-label` y manejadores. Solo sustituye el dibujo interior.
- El estado de lámpara y pilotos sale de `EstadoTablero`. Nunca se guarda estado visual propio que pueda contradecirlo.
- Orden de capas dentro del SVG: panel → sombras del cable → cable → placas → clavijas. Así el cable no tapa el texto de las placas (requisito 8.7 de `tablero-cable`). El cable pasa por delante de la madera y las clavijas, pero por detrás de las placas.

## Lámpara y pilotos: estados que no dependen del color

| Estado | Color | Forma y textura | Movimiento |
|---|---|---|---|
| apagada | cristal oscuro `--luz-apagada` | sin brillo, sin halo | ninguno |
| encendida | ámbar | brillo interior con reflejo | ninguno |
| hablando | ámbar | brillo más un anillo de halo exterior y filamento visible | parpadeo suave del halo |

Con `prefers-reduced-motion`, "hablando" se muestra fija: conserva el anillo, así se distingue de "encendida" sin animación.

Pilotos: luz encendida = disco relleno ámbar con borde. Libre = contorno hueco, como en la línea 06 de Figma. Se distinguen por relleno, no solo por color. El número de luces encendidas también está en el `aria-label` de la clavija.

## Cable trenzado y sombra 2,5D

`CableTrenzado` recibe `puntos` y los dibuja en capas sobre el mismo trazo, de abajo arriba:

1. Sombra lejana (se separa y se difumina hacia abajo).
2. Sombra de contacto (pegada cerca de la clavija, desenfoque pequeño).
3. Borde (7 px, tono oscuro).
4. Cuerpo (5,2 px, color base).
5. Relieve (3 px, tono brillo).
6. Brillo (1,2 px, claro).
7. Trenzado: trazo discontinuo `0.9 1.9` encima.

Los colores de cada capa salen de tokens por color de cable.

### Separación de la sombra donde más cuelga

Función pura nueva, `lib/geometriaCable.ts` (probada con Vitest, sin DOM):

- `holgura(puntos)`: para cada punto, distancia perpendicular a la cuerda recta entre el primer y el último punto, hacia abajo.
- `desplazamientoSombra(puntos, maximo)`: devuelve para cada punto un desplazamiento `(dx, dy)` que vale 0 cerca de los extremos y crece con la holgura, hasta `maximo`. La luz viene de arriba a la izquierda, así que el desplazamiento va hacia abajo y a la derecha.
- La sombra lejana se dibuja con esos puntos desplazados. La de contacto usa un desplazamiento fijo y pequeño.

Resultado: cerca de la clavija y del pasacables la sombra toca el cable. En el punto más bajo se separa de la madera, y el cordón parece suspendido delante del panel. Si el cable está casi tenso, la separación es mínima (ver conflicto B).

El desenfoque de la sombra lejana se hace con un `filter` SVG (`feGaussianBlur`) estático, definido una vez. No se anima el filtro, solo cambia la trayectoria.

## Animaciones

| Animación | Mecanismo | Reduced motion |
|---|---|---|
| Parpadeo de lámpara `hablando` | CSS `@keyframes` sobre la opacidad del halo (no sobre el tamaño, para no repintar layout) | desactivado, halo fijo |
| Rebote al encajar | clase temporal en la clavija al pasar a `enchufada`, `@keyframes` de escala 280 ms con efecto de muelle | desactivado, sin escala |
| Balanceo suave del cable | desplazamiento lateral mínimo del grupo de la sombra lejana y un leve ángulo del cordón cuando está enchufado y en reposo. No toca `puntos` ni la simulación. | desactivado |

El balanceo es un adorno visual aplicado en el SVG (transform sobre el grupo). La simulación de `lib/cuerda.ts` no cambia.

Las animaciones se declaran en un archivo CSS junto a los tokens (`styles/animaciones.css`, importado desde `app/layout.tsx`) con un único bloque `@media (prefers-reduced-motion: reduce)`. Un hook `useReducedMotion` en `components/` pasa `reducido` a los componentes que necesiten decidir en JS (por ejemplo `CableTrenzado`).

## Sonido

### Arquitectura

El steering manda que los componentes no reproducen audio: llaman a `onSonido`. Se mantiene así.

```
Tablero ── onSonido("enchufar"|"desenchufar"|"rebote") ──┐
EstadoTablero (prop) ── diff ── lib/sonidoEventos ───────┼─► ProveedorSonido ─► lib/sonidoMotor (Web Audio)
Botón ambiente ──────────────────────────────────────────┘
```

- `lib/sonidoEventos.ts` (puro, probado con Vitest). Función `sonidosPorCambio(antes, despues, miIdentity): Sonido[]`:
  - `conexion`: mi identity aparece en una línea y antes no estaba en ninguna, o estaba en otra.
  - `timbre`: en la línea donde estoy, aparece un abonado que antes no estaba y no soy yo. No suena cuando entro yo en una línea que ya tiene gente.
  - Las demás transiciones no producen sonido.
- `lib/sonidoMotor.ts`: envoltorio de Web Audio. Usa `AudioContext`, así que no es lógica pura. Se prueba con un `AudioContext` simulado, solo para la lógica de carga y reproducción.
- `components/ProveedorSonido.tsx`: contexto de React. Expone `reproducir(nombre)`, `ambienteActivo` y `alternarAmbiente()`. Recibe `estado` y `miIdentity` para aplicar `sonidosPorCambio`. Conecta `onSonido` del Tablero con `reproducir`.

### Mapa de sonidos

| Origen | Archivo | Notas |
|---|---|---|
| `onSonido("enchufar")` | `enchufar.mp3` | suena en el momento del clic o la suelta |
| `onSonido("desenchufar")` | `desenchufar.mp3` | |
| `onSonido("rebote")` | `desenchufar.mp3` | `playbackRate ≈ 0.8` y ganancia baja. Sin archivo propio. |
| cambio de estado: entro en una party | `conexion.mp3` | confirma que la conexión llegó, tras el `enchufar` |
| cambio de estado: alguien entra en mi party | `timbre.mp3` | |
| ambiente | `ambiente.mp3` | bucle, ganancia ≈ 0,05 |

### Latencia menor de 50 ms

- Al montar, `ProveedorSonido` crea el `AudioContext` (queda en estado `suspended` sin gesto), descarga los cinco archivos con `fetch` y los decodifica con `decodeAudioData` a `AudioBuffer`. Decodificar no requiere gesto.
- Reproducir es crear un `AudioBufferSourceNode`, conectarlo a un `GainNode` y llamar a `start()`. Sin red ni decodificación en el clic.
- En el primer `pointerdown` o `keydown` de la página se llama a `context.resume()`. Como el clic de enchufar es un gesto, el contexto ya está activo en la primera reproducción.
- Si un buffer aún no está listo, ese sonido se omite en silencio. No se retrasa el clic.
- Se mide con `performance.now()` entre la llamada a `reproducir` y `source.start()`. Esto mide el código, no la latencia de la salida de audio del dispositivo (ver Pruebas).

### Ambiente

- Apagado hasta el primer gesto: no se inicia antes de que el usuario interactúe.
- En el primer gesto, si el usuario no lo ha apagado, empieza el bucle con un fundido corto de entrada.
- El botón de la repisa es un `role="switch"` con `aria-checked` y etiqueta "Sonido ambiente". Apagarlo detiene o silencia solo el ambiente. Los sonidos de acción siguen sonando.
- El estado del botón vive en memoria del cliente, sin base de datos ni almacenamiento persistente.

## Accesibilidad

- Foco de teclado: anillo `--foco-anillo` (latón claro), grosor mínimo 3 px y separación de 2 px. Se aplica con `:focus-visible` en la clavija, el interruptor de ambiente y los campos de la tarjeta. El contorno del navegador no se elimina sin sustituirlo.
- Contraste mínimo AA (4,5:1 para texto normal, 3:1 para texto grande y para componentes de interfaz):
  - Placas: texto `--tinta` sobre latón claro. Se verifica en la tarea 1 con cálculo numérico y se anota el ratio.
  - Tarjeta: `--tinta` sobre `--papel`. Los textos auxiliares (por ejemplo "Cable granate") se verifican igual.
  - Textos sobre madera: `--texto-suave` sobre `--madera-oscura`.
- Estado de la lámpara sin depender del color: anillo y filamento (ver tabla). Además, el `aria-label` de la clavija ya incluye el número de abonados.
- Teclado (conserva el de `tablero-cable`): Tab recorre las clavijas, Enter y Espacio enchufan, Escape desenchufa.
- `prefers-reduced-motion`: ver Animaciones.

## Maquetación a 1280 y 1920

La escena tiene un tamaño de diseño fijo de 1280×800 (el de Figma). Un contenedor la escala con CSS para que quepa en la ventana sin deformarla: `escala = min(anchoVentana / 1280, altoVentana / 800)`, centrada sobre `--fondo-escena`.

- 1280×720: escala 0,9. Todo cabe.
- 1920×1080: escala 1,35, la escena ocupa 1728×1080 con bandas laterales oscuras.
- Un solo SVG con `viewBox="0 0 1280 800"` contiene panel, clavijas, cable y repisa. Así las coordenadas del arrastre y del pasacables son las mismas en cualquier escala, y `convertirCoordenadas` de `tablero-cable` sigue valiendo.
- El texto de las placas es SVG o HTML escalado con la escena. No se cambia el tamaño de fuente según el ancho de ventana.

Geometría de referencia (medida a ojo en la captura, se confirma en la tarea 1): panel en x 108–1172, y 97–623. Centros de clavija en x 295, 640 y 985, y en y 291 y 531. Placas en y 160 y 400. Repisa en y 641–770. Pasacables en torno a (600, 648).

## Gestión de errores

- Audio no disponible (`AudioContext` ausente o archivo con 404): el motor se desactiva sin lanzar excepciones. La app sigue funcionando en silencio.
- Fuente que no carga: `next/font` aplica un tipo de respaldo con el mismo estilo (serif, monospace). No se bloquea el renderizado.
- Navegador sin `matchMedia`: se asume movimiento normal, igual que en `tablero-cable`.
- `puntos` vacío o de un solo punto: `CableTrenzado` no dibuja nada y no lanza error.

## Estrategia de pruebas

- Vitest (lógica pura): `lib/geometriaCable.ts` (holgura cero en los extremos, máxima en el punto más bajo, desplazamiento acotado) y `lib/sonidoEventos.ts` (entrar, cambiar de línea, entrada de otro, entrada con sala llena, sin cambios). Las propiedades se generan con `fast-check` si `tablero-cable` ya lo añadió. Si no, se usan ejemplos.
- Vitest (motor de sonido): `AudioContext` simulado. Comprueba que `reproducir` no decodifica, que el ambiente no arranca antes del primer gesto y que tras apagarlo no vuelve a sonar.
- Contraste: un test que calcula el ratio de los pares de tokens (texto/fondo) a partir de `tokens.css` y falla por debajo de AA.
- Playwright: arrastre del cable (el de `tablero-cable`) con captura a 1280×720 y a 1920×1080. La captura es una revisión visual manual. No se compara píxel a píxel contra Figma.
- Revisión manual: comparación con Figma, `prefers-reduced-motion` activado, navegación por teclado.
- No se puede probar de forma automática: la latencia real de audio en el dispositivo y el parecido visual con el material de época. Se verifican de oído y a ojo.
