---
inclusion: fileMatch
fileMatchPattern: "components/**/*.tsx"
---

# Estilo 1929 — Centralita

Fuente de verdad del diseño: Figma "Centralita — UI"
https://www.figma.com/design/hMGWuVY4NIu6Jkx1GBGhzm

Pantallas (página "Pantallas"): 1 · Tarjeta de abonado, 2 · Tablero en reposo, 3 · Tablero en uso.
Componentes (página "Componentes"): Lámpara, Clavija, Placa, Puesto, Pilotos, Clavija macho, Texturas.
Si algo de este archivo choca con Figma, manda Figma y avisa.

## Colores (usar siempre como variables CSS, nunca hex sueltos)

```css
:root {
  --madera-oscura: #2B1D14;
  --madera-media:  #4A3222;
  --laton-base:    #B0843A;
  --laton-claro:   #D8B46C;
  --laton-oscuro:  #7A5A24;
  --luz-ambar:     #F2B440;
  --luz-apagada:   #22170F;
  --papel:         #F3EAD8;
  --tinta:         #1F1B16;
  --texto-suave:   #D9CCB4;
  --cable-granate: #7A2230;
  --cable-verde:   #2F5D3A;
  --cable-azul:    #1F3A5F;
  --cable-mostaza: #C9A227;
}
```
### Tokens añadidos (definidos en `styles/tokens.css`)
Los valores marcados «estimado» no se pudieron leer en Figma y se ajustan a ojo.
```css
:root {
  /* Latón (de Figma: placa y disco de número) */
  --laton-brillo: #FBEBB8;
  --laton-borde:  #5E4216;
  --tinta-laton:  #2A1C0A;   /* texto sobre latón */
  /* Luz */
  --luz-ambar-nucleo: #FFE3A0;
  --luz-halo: rgba(242, 180, 64, 0.55);
  /* Fondo y cuero (estimados) */
  --fondo-escena: #1A110B;
  --cuero: #3A2619;
  --cuero-pespunte: #8A6A3A;
  --madera-veta: 0.35;       /* opacidad del grano */
  /* Cable: tono oscuro y brillo por color (granate del steering; el resto estimado) */
  --cable-granate-oscuro: #5E1823;  --cable-granate-brillo: #8C2C3B;
  --cable-verde-oscuro:   #1E3D26;  --cable-verde-brillo:   #437A52;
  --cable-azul-oscuro:    #12243D;  --cable-azul-brillo:    #31578A;
  --cable-mostaza-oscuro: #8A6F14;  --cable-mostaza-brillo: #E0BE4A;
  /* Tipografía y tamaños */
  --fuente-titulo / --fuente-tarjeta / --fuente-texto   /* next/font con respaldo */
  --texto-placa: 15px; --texto-etiqueta: 12px; --texto-numero: 10.5px;
  --texto-titulo-grande: 28px; --texto-cursiva: 14px; --texto-cuerpo: 14px;  /* estimados los tres */
  /* Espaciados, radios y medidas */
  --espacio-1: 4px; --espacio-2: 8px; --espacio-3: 12px; --espacio-4: 16px; --espacio-6: 24px; --espacio-8: 32px;
  --espacio-puesto: 10px;
  --radio-pieza: 6px;
  --ancho-escena: 1280px; --alto-escena: 800px;
  --lampara: 32px; --clavija: 40px; --placa-ancho: 156px; --placa-alto: 34px;
  --pilotos-ancho: 39px; --pilotos-alto: 6px; --disco-numero: 20px;
  /* Foco */
  --foco-anillo: var(--laton-claro); --foco-grosor: 3px; --foco-separacion: 2px;
  /* Sombras (filtros CSS) y movimiento */
  --sombra-pieza, --sombra-pieza-filtro, --sombra-panel-filtro,
  --sombra-cable-contacto-filtro, --sombra-cable-lejana-filtro
  --duracion-parpadeo: 1.2s; --duracion-rebote: 280ms; --duracion-balanceo: 5s;
  --amplitud-balanceo: 1.5px; --duracion-piloto: 300ms;
}
```
Alias provisionales (se retiran cuando nadie los use): `--color-nogal`, `--color-laton`, `--color-ambar`, `--color-cable-*`, `--fuente-placa`, `--radio-encaje`, `--ancho-tablero`.
Nota: Figma dibuja la placa con radio 2,5 px. Manda el radio de 6 px de este archivo (`--radio-pieza`).

## Tipografía

- Títulos y placas: Playfair Display (Título/Grande, Título/Placa, Título/Cursiva).
- Tarjeta de abonado (nombre a máquina): Special Elite.
- Texto de interfaz y etiquetas: IBM Plex Sans (Texto/Cuerpo, Texto/Etiqueta).
- Cargar con next/font. Nada de Inter, Roboto ni fuentes del sistema a la vista.

## Reglas del tablero

- 6 líneas en rejilla 3 × 2 que ocupa todo el panel.
- Orden de cada línea, de arriba abajo: placa con nombre → ocupación → lámpara → pilotos → clavija con disco de número.
- Lámpara: `apagada` (sala vacía), `encendida` (hay gente), `hablando` (alguien habla; parpadeo suave ámbar).
- Pilotos: uno por persona en la sala, de 0 a 4.
- Solo se dibuja TU cable. A los demás se les ve por lámparas y pilotos, nunca con cordones.
- En reposo, tu clavija macho está de pie en el pasacables de latón de la repisa, con un halo suave y la etiqueta "Tu cable · arrástralo a una clavija".

## Física del cordón (lib/cuerda.ts)

- Cordón tenso por contrapeso: casi recto con una caída leve, nunca colgando en curva de comba.
- Sale vertical del muelle de la clavija y entra en el pasacables de la repisa; desaparece oscureciéndose bajo el labio de latón.
- Nunca tapa el texto de una placa.
- Capas del trazo: 7 px #5E1823, 5.2 px granate, 3 px #8C2C3B, brillo de 1.2 px y trenzado discontinuo `0.9 1.9`.
- Sombra en dos capas: "contacto" pegada cerca de la clavija (desenfoque pequeño) y "lejana" que se separa y se difumina hacia abajo.

## Luz, materiales y acabados

- Luz única desde arriba a la izquierda: brillos arriba-izquierda, sombras abajo-derecha. Coherente en todo.
- Sensación 2.5D con sombras y degradados; en la app, paralaje sutil. Nada de 3D real.
- Grano/ruido SOLO en madera, cuero y papel. El latón es liso con degradado, sin ruido.
- Esquinas redondeadas de 6 px.
- Sin sellos ni textos decorativos tipo "EN SERVICIO".
- Prohibido el look genérico: sin degradados morados, sin glassmorphism, sin emojis, sin sombras de tarjeta tipo SaaS.

## Accesibilidad

- Todo se puede hacer con teclado: Tab recorre las clavijas, Enter/Espacio enchufa, Escape desenchufa.
- Foco visible: anillo de latón claro (`--foco-anillo`, 3 px, separado 2 px) alrededor de la clavija enfocada (variante `foco`). No se usa el ámbar: es el color de la lámpara y se confundiría con su estado. Esto cambia lo que dice Figma (anillo ámbar).
- Cada clavija tiene `aria-label` con nombre de sala y número de personas.
- Con `prefers-reduced-motion`: sin balanceo del cordón ni parpadeo; la lámpara "hablando" se muestra fija.
- Contraste mínimo AA en todo el texto.

## Sonido

- Los componentes no reproducen audio directamente: llaman a `onSonido("enchufar" | "desenchufar" | "timbre" | ...)`.
- Archivos en `public/sonidos/`.

## Inventario del Figma "Centralita — UI" (leído con el power de Figma)

Archivo `hMGWuVY4NIu6Jkx1GBGhzm`. Dos páginas: "Pantallas" (1:4) y "Componentes" (0:1). Pantallas de escritorio de 1280×800. Las variables de la colección «Centralita» no se pudieron leer por la API (devolvió vacío), así que los valores de color de este archivo siguen siendo los de arriba.

### Pantallas

**1 · Tarjeta de abonado** (`29:3825`). Fondo de nogal. Placa de latón "CENTRALITA" con "MADRID · 1929" debajo. Marco de cuero con esquinas de latón y pespunte discontinuo. Dentro, una tarjeta de papel:
- Cabecera "COMPAÑÍA DE TELÉFONOS" y "Nº 07" en tinta roja.
- Título "Tarjeta de abonado".
- Campo "NOMBRE DEL ABONADO" en Special Elite, con línea de puntos.
- Muestra de cable "Tu cable será granate".
- Botón de latón "Recibir mi cable".
- Pie "Sin registro: tu nombre solo dura esta sesión."
- Bajo el marco, en cursiva: "En homenaje a las operadoras de la Gran Vía".

**2 · Tablero en reposo** (`32:3825`). Igual que la 3, con estas diferencias:
- Cabecera: "2 parties activas / 3 abonados en línea".
- Indicación en la repisa: "Arrastra tu cable hasta una clavija" y "Las lámparas encendidas tienen gente dentro".
- Tu clavija macho está de pie en el pasacables (`Pasacables (fondo)`, `Pasacables (labio)` y `Sombra del pasacables`), con `Halo de ayuda` y la etiqueta "Tu cable · arrástralo a una clavija".

**3 · Tablero en uso** (`19:409`):
- **Cabecera:** placa "CENTRALITA" con "MADRID · 1929", y a la derecha "3 parties activas / 6 abonados en línea" y un reloj de bolsillo con números romanos (IIII en lugar de IV).
- **Panel:** moldura de madera con marco interior de latón fino y 4 tornillos en las esquinas. Contiene las 6 líneas en rejilla 3 × 2.
- **Repisa de cuero** (con grano y pespunte), bajo una barra de latón:
  - Izquierda: tarjeta de abonado mini ("ABONADO Nº 07", "Inés", muestra "Cable granate").
  - Centro: "Conectada a Tertulia del café" en cursiva. Debajo, una fila con un punto por persona: "Lucía · hablando" (punto ámbar), "Andrés", "Inés (tú)". Al pie: "Tira del cable o haz doble clic en la clavija para colgar".
  - Derecha: llave de micrófono (interruptor de latón) con la etiqueta "Micrófono abierto".
- **Cable:** el cordón granate sale de la clavija 01, cruza el panel en diagonal y entra por el pasacables de la barra de latón. El estilo de arriba dice "casi recto". En esta pantalla el trazo es una diagonal larga con ligera curva.

### Líneas del tablero (pantalla 3)

| N.º | Nombre | Ocupación en Figma | Lámpara |
|---|---|---|---|
| 01 | Tertulia del café | 3 abonados | encendida (fuerte) |
| 02 | Gran Vía 28 | Vacía | apagada |
| 03 | Radio de galena | 1 abonado | encendida |
| 04 | Verbena | Vacía | apagada |
| 05 | Línea de guardia | 2 abonados | encendida |
| 06 | Sala de estudio | Vacía | apagada |

Cada línea, de arriba abajo: placa de latón, texto de ocupación, lámpara, pilotos, clavija. A la izquierda de la clavija hay un disco de latón con el número. La clavija 01, la tuya, aparece con el cable enchufado.

### Componentes (página "Componentes")

| Componente | Variantes | Tamaño |
|---|---|---|
| Lámpara (`18:179`) | `estado=apagada`, `encendida`, `hablando` | 32×32 |
| Clavija (`18:453`) | `estado=normal`, `foco` (anillo ámbar en Figma; en código, latón claro), `enchufada` (con cordón) | 40×40 |
| Placa (`18:454`) | única | 156×34 |
| Puesto (`18:462`) | única: placa, "Vacía", lámpara, 4 pilotos y clavija con número | 156×168 |
| Pilotos (`11:37`) | `personas=0` a `personas=4` | 39×6 |
| Clavija macho (`8:47`) | única: vástago de latón, anillo negro, muelle y cordón granate | 24×126 |

Texturas, sección "Texturas (generadas con IA de Figma)": `Textura / Nogal`, `Textura / Latón` y `Textura / Nogal HD`. Úsalas como referencia de material, no como imágenes finales.

### Elementos de Figma que el archivo de estilo no recogía

- Cabecera con contadores de parties y abonados, y reloj.
- Repisa de cuero con tarjeta mini, indicación de estado y llave de micrófono.
- Lista de nombres en la repisa ("Lucía · hablando", etc.).
- Textos de ocupación bajo cada placa ("Vacía", "3 abonados").
- Doble clic en la clavija para colgar.

### Puntos a decidir antes de implementar

- **Texto de estado.** `product.md` dice que el estado se lee en lámparas y cables, no en texto. Figma incluye contadores, "N abonados" y la lista de nombres. Hay que decidir cuáles se implementan.
- **Llave de micrófono.** `Abonado.silenciado` existe en `lib/tipos.ts`, pero `EventosTablero` no tiene ningún evento para silenciar. Añadirlo cambia el contrato y requiere acuerdo de las tres specs.
- **Doble clic.** Añadir al desenchufar por teclado (Escape) y por arrastre.
- **Cable.** La regla de "casi recto" y la diagonal larga de la pantalla 3 no coinciden del todo. Manda Figma si hay conflicto, pero conviene confirmarlo.
