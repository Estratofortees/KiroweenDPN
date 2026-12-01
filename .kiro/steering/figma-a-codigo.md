---
inclusion: always
---

# Figma → código: reglas de la interfaz de Centralita

Diseño: archivo de Figma «Centralita — UI». Las piezas listas para usar están en la página **«Export para código»**, exportadas en `public/figma/`. Las capturas de referencia están en `docs/referencia/`.

## 1. Regla principal: el diseño es un escenario fijo de 1280 × 800

- **El tablero (pantallas 2 y 3)** ya es un `<svg class="tablero" viewBox="0 0 1280 800" preserveAspectRatio="xMidYMid meet">`. Se mantiene así: el viewBox es el escenario y se escala solo.
  - Las coordenadas de la tabla del punto 4 son coordenadas del viewBox.
  - El arrastre del cable debe pasar el puntero a coordenadas del SVG, con `getScreenCTM().inverse()`.
- **La tarjeta (pantalla 1)** se monta igual: un SVG con el mismo viewBox, o un `<div>` de 1280×800 escalado con `transform: scale(min(anchoVentana / 1280, altoVentana / 800))`.
  - El `<input>` y el `<button>` reales van encima, en sus coordenadas, para que funcionen el teclado y los lectores de pantalla.
- No conviertas el tablero a flex ni a grid, ni lo hagas responsive por dentro.

## 2. Imágenes: solo archivos locales

- **Nunca** uses URL de `figma.com/api/mcp/asset/...` ni de `localhost:3845` en el código. Caducan a los 7 días y en producción salen en blanco.
- Todas las imágenes salen de `public/figma/` (lista en el punto 3).
  - Dentro del SVG, como `<image href="/figma/..." x y width height>`, con `width`/`height` iguales al **tamaño en el escenario** (la mitad del PNG, que está a 2x).
  - Fuera del SVG, con `next/image`.
- **Sustituye lo dibujado a mano por las imágenes.** Hoy el SVG del tablero tiene unos 800 nodos y unos 95 degradados para imitar la madera, las placas, las lámparas y las clavijas. Cámbialos por:
  - `fondos/tablero.png` para todo el decorado.
  - Un solo PNG por estado de lámpara y de clavija.
  - `placa/vacia.png` con el nombre como `<text>` encima.
- No dejes `feTurbulence` ni texturas imitadas con filtros. El grano, el ruido y las texturas de madera, cuero y papel ya están dentro de los fondos.
- Se quedan en código: textos, pilotos, discos con número, agujas del reloj, halo de ayuda y el cable con sus sombras.

## 3. Archivos exportados (`public/figma/`)

Si Figma añade `@2x` al nombre del archivo, quítalo.

| Archivo | PNG (px) | En el escenario (px) | Uso |
|---|---|---|---|
| `fondos/tablero.png` | 2560×1600 | 1280×800 | Fondo de las pantallas 2 y 3: panel, moldura, tornillos, placa CENTRALITA, barra de latón, repisa de cuero con pespunte y el agujero del pasacables |
| `fondos/tarjeta.png` | 2560×1600 | 1280×800 | Fondo de la pantalla 1, con la tarjeta y la línea punteada del campo, sin texto escrito, sin botón y sin la muestra de color |
| `lampara/apagada.png`, `encendida.png`, `hablando.png` | 352×352 | 176×176 | Lámpara de 32 px centrada, con el halo incluido |
| `clavija/normal.png`, `foco.png`, `enchufada.png` | 160×160 | 80×80 | Clavija de 40 px centrada. `enchufada.png` va sin cordón; el muelle acaba en centro + 26 |
| `clavija-macho.png` | 160×336 | 40×84 | Clavija vista de lado, sin cordón. Punta en (20, 12) y muelle en (20, 69) |
| `placa/vacia.png` | 360×116 | 180×58 | Placa de latón de 156×34 en (12, 12). El nombre va encima como texto |
| `reloj/esfera.png` | 192×192 | 96×96 | Caja y esfera del reloj (72 px) en (12, 12) |
| `reloj/cristal.png` | 192×192 | 96×96 | Reflejo del cristal. Va encima de las agujas |
| `reloj/agujas.svg` | — | 96×96 | Solo como referencia de forma y color. Las agujas se dibujan en código y giran alrededor del centro (48, 48) del marco |
| `interruptor/abierto.png` | 164×100 | 82×50 | Llave del micrófono (66×34) en (8, 8) |
| `pasacables/labio.png` | 84×52 | 42×26 | Labio de latón. Va **por encima** del cable, para que el cable se meta debajo |
| `tarjeta-mini/papel.png` | 508×198 | 254×99 | Papel de la tarjeta de la repisa (230×75) en (12, 12) |
| `boton/recibir-cable.png` | 832×144 | 416×72 | Botón de latón de la pantalla 1 (392×48) en (12, 12) |
| `texturas/trenzado.png` | 256×256 | patrón de 30×30 | Trenzado de algodón, gris neutro. Se usa como `<pattern>` en el cable y en las muestras del selector de color |
| `texturas/nogal.jpg`, `texturas/laton.jpg` | — | — | Texturas originales, por si hacen falta en piezas nuevas |

## 4. Coordenadas en el escenario (px, esquina superior izquierda salvo que diga «centro»)

**Puestos (6 líneas, 3 columnas × 2 filas).** Origen de cada puesto `(x0, y0)`:
- Fila 1: `(217, 144)`, `(562, 144)` y `(907, 144)`
- Fila 2: `(217, 384)`, `(562, 384)` y `(907, 384)`

Dentro de cada puesto, que mide 156 de ancho:

| Pieza | Posición |
|---|---|
| Placa (imagen) | `(x0 − 12, y0 − 12)`. Nombre centrado en `(x0 + 78, y0 + 17)` |
| Ocupación («Vacía», «1 abonado», «N abonados») | centrado en x = x0 + 78, parte superior en y = y0 + 44. IBM Plex Sans 12, `#D9CCB4`; `#F2B440` si alguien habla en la línea |
| Lámpara | centro en `(x0 + 78, y0 + 86)`, imagen en `(x0 − 10, y0 − 2)` |
| Pilotos | centro en `(x0 + 78, y0 + 115)`: 4 puntos de 6 px separados 5 px |
| Clavija | centro en `(x0 + 78, y0 + 148)`, imagen en `(x0 + 38, y0 + 108)` |
| Disco con el número | centro en `(x0 + 36.5, y0 + 148)`, de 20 px |

**Resto del tablero:**

| Pieza | Posición |
|---|---|
| Texto «N parties activas» | `text-anchor: end` en x = 1074, parte superior en y = 30. Playfair Display SemiBold 17, `#F3EAD8`. N = líneas con al menos un abonado |
| Texto «N abonados en línea» | `text-anchor: end` en x = 1074, parte superior en y = 55. IBM Plex Sans 12, `#D9CCB4`. N = abonados en todas las líneas |
| Reloj (imágenes) | `(1076, 2)`. Centro de las agujas en `(1124, 50)` |
| Tu clavija en reposo | imagen `clavija-macho.png` de 40×84 en `(792, 560)`. El cable empalma en (812, 630) |
| Halo de ayuda (pantalla 2) | círculo de 76 px en `(774, 568)`, ámbar difuso |
| «Tu cable · arrástralo a una clavija» | `(838, 588)`. IBM Plex Sans 12, color `#F2B440` |
| Pasacables | agujero en `(797, 641)`, de 30×14. Labio (imagen) en `(791, 635)` |
| Tarjeta mini | imagen en `(132, 663)`. Textos en `(158, 685)`: etiqueta, nombre y muestra de color |
| Indicación central | centrada en x = 640, entre y = 680 y y = 750 |
| Llave del micrófono | imagen en `(993, 688)`. Texto en `(1077, 697)` |

**Pantalla 1 (tarjeta):**

| Pieza | Posición |
|---|---|
| Campo de nombre | `<input>` transparente en `(444, 404)`, de 392×36. Special Elite 24, color `#1F1B16`, sin borde |
| Muestra de color | barra de 40×8 con radio 4 en `(444, 463)` y el texto «Tu cable será …» en `(494, 458)` |
| Botón | `<button>` en `(444, 493)`, de 392×48, con la imagen en `(432, 481)`. Al pulsarlo baja 1 px y oscurece un 8 %. Foco visible con un contorno de 2 px en `#D8B46C` |

## 5. Tipografías: con `next/font`, nunca con nombres sueltos

- Los archivos están en `public/fuentes/` (Google Fonts, subconjunto latino, fuentes variables) y se cargan con `next/font/local` en `app/layout.tsx`. Con `next/font/google` el build fallaba a veces al descargarlas.

- **Playfair Display**, pesos 600 y 700 y la cursiva 400: placas, títulos y la indicación central.
- **Special Elite**, 400: nombre del abonado, números de línea y «Nº 07».
- **IBM Plex Sans**, pesos 400, 500 y 600: textos pequeños.
- Clases como `font-['Playfair_Display:Bold']` **no funcionan**: el navegador pone otra letra. Usa las variables CSS de `next/font`.

## 6. Colores (variables CSS)

```css
--madera-oscura:#2B1D14; --madera-media:#4A3222;
--laton:#B0843A; --laton-claro:#D8B46C; --laton-oscuro:#7A5A24;
--ambar:#F2B440; --cristal-apagado:#22170F;
--papel:#F3EAD8; --tinta:#1F1B16; --texto-suave:#D9CCB4;
--cable-granate:#7A2230; --cable-verde:#2F5D3A; --cable-azul:#1F3A5F; --cable-mostaza:#C9A227;
```

Textos sobre las placas: `#2A1C0A` con `text-shadow: 0 1px 0 rgba(255,242,200,.55)`.

## 7. El cable (SVG en código, encima del fondo)

- **Grosor y color:** trazo de 5 px en el color del abonado. Encima, un brillo de 1,5 px en `rgba(255,255,255,.25)` desplazado hacia arriba a la izquierda.
- **Dos sombras** en capas aparte, por debajo del cable:
  - De contacto: el mismo trazo desplazado (2, 3), negro al 50 % y desenfocado 2 px.
  - Lejana: desplazada (8, 14), negro al 30 % y desenfocada 6 px.
  - La sombra va pegada junto a la clavija y se separa a medida que baja.
- **Recorrido:** sale vertical de la clavija curvándose poco a poco y baja casi recto hasta el pasacables, con una comba ligera.
- **Orden de capas:** fondo → puestos → sombras del cable → cable → `pasacables/labio.png` → textos de la repisa.

## 8. Comprobación antes de dar algo por terminado

1. Abre la pantalla a 1280×800 y compárala con `docs/referencia/` a la vez. Cada pieza debe caer en el mismo píxel, con un margen de ±2 px.
2. Busca en el código `figma.com/api` y `localhost:3845`. Debe dar 0 resultados.
3. Prueba a 1920×1080 y a 1440×900: se escala sin moverse nada ni cortarse.
4. `npm run build` sin errores. Después, revisa la web publicada en Vercel con la caché desactivada.
