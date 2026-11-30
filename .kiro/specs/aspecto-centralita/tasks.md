# Implementation Plan: Aspecto Centralita

## Overview

Las tareas se ejecutan por orden y por separado. Las tareas 6, 7, 8 y 9 dependen de `tablero-y-cable` (carpeta `.kiro/specs/tablero-cable`): necesitan su cuerda, su Tablero y su `onSonido`. Las tareas 1 a 5 y 10 se pueden hacer con piezas aisladas (solo props). Los requisitos citados están en `requirements.md` de esta spec.

## Tasks

- [x] 1. Tokens de diseño
  - [x] 1.1 Crear `styles/tokens.css` con los colores (nogal, latón, ámbar y los cuatro colores de cable con sus tonos oscuro y brillo), las tipografías (época para placas, máquina de escribir para la tarjeta), los espaciados, los radios y las sombras, sacados del diseño de Figma
    - Mantener los nombres provisionales (`--color-nogal`, `--color-laton`, `--color-ambar`, `--color-cable-*`) como alias.
    - _Requisitos: 1.1, 1.2, 1.3, 1.6, 1.7, 14.3_
  - [x] 1.2 Comprobar que los tokens coinciden con `.kiro/steering/estilo-1929.md` y añadir ahí lo que falte
    - Si Figma y `estilo-1929.md` chocan, manda Figma y se avisa.
    - _Requisitos: 1.4, 12.1_

- [x] 2. PanelMadera y PlacaLaton
  - [x] 2.1 Crear `components/visual/PanelMadera.tsx`: fondo de madera de nogal con textura sutil en CSS o SVG, sin imágenes con derechos; moldura, marco interior de latón y cuatro tornillos
    - _Requisitos: 3.1, 12.7, 14.1, 14.2, 14.6_
  - [x] 2.2 Crear `components/visual/PlacaLaton.tsx`: placa de latón con el nombre de la party (de `config/lineas.ts`) y buen contraste, completo hasta 24 caracteres
    - _Requisitos: 3.4, 3.5, 12.3, 14.2_
  - [x] 2.3 Repartir las parties en una rejilla de 2 filas de 3 por todo el panel, según `fila` y `columna`
    - _Requisitos: 3.2, 3.3, 3.7_

- [x] 3. Lampara
  - [x] 3.1 Crear `components/visual/Lampara.tsx` con tres estados: `apagada`, `encendida` y `hablando` (parpadeo con halo)
    - _Requisitos: 4.1, 4.2, 4.3, 9.1_
  - [x] 3.2 Con `prefers-reduced-motion`, mostrar `hablando` con brillo fijo y anillo de halo en vez de parpadeo
    - _Requisitos: 9.4, 9.5, 9.6_
  - [x] 3.3 Distinguir cada estado también sin color (brillo, halo o forma)
    - _Requisitos: 4.4, 12.5_

- [x] 4. PilotoAbonado
  - [x] 4.1 Crear `components/visual/PilotoAbonado.tsx`: fila de pilotos pequeños bajo cada lámpara, uno por persona conectada; disco relleno si está encendido y contorno hueco si está libre
    - _Requisitos: 4.5, 4.6, 5.3, 12.5_
  - [x] 4.2 Encender y apagar los pilotos con una transición suave al entrar o salir alguien (sin transición con movimiento reducido)
    - _Requisitos: 4.7, 9.4_

- [x] 5. Clavija
  - [x] 5.1 Crear `components/visual/Clavija.tsx` con los estados `normal`, `foco` (contorno de latón claro bien visible) y `enchufada`, y el disco de latón con el número
    - _Requisitos: 6.1, 6.2, 6.3, 6.5, 12.1, 12.2_
  - [x] 5.2 Dejar espacio suficiente para que el cable no tape el título de la sala
    - _Requisitos: 3.3, 7.7_

- [x] 6. CableTrenzado (depende de tablero-y-cable)
  - [x] 6.1 Crear `lib/geometriaCable.ts` con `holgura(puntos)` y `desplazamientoSombra(puntos, maximo)`, con tests de Vitest (extremos a 0, máximo en el punto más bajo, listas vacías o de un punto)
    - _Requisitos: 7.5, 7.6, 7.8_
  - [x] 6.2 Crear `components/visual/CableTrenzado.tsx`: aspecto trenzado en los cuatro colores, encima de la cuerda de `tablero-y-cable` (usa `puntos` de `lib/cuerda.ts` sin modificarla)
    - _Requisitos: 7.1, 7.2, 7.3, 7.8, 7.9, 2.2_
  - [x] 6.3 Estética 2,5D: el cordón cuelga por delante del panel y por detrás de las placas; su sombra se separa de la madera donde más cuelga
    - _Requisitos: 7.4, 7.5, 7.6, 7.7, 14.1, 12.7_
  - [x] 6.4 Rebote al encajar y balanceo suave, sin tocar `puntos`; ninguno de los dos con reducir movimiento
    - _Requisitos: 6.4, 9.2, 9.3, 9.4_

- [x] 7. TarjetaAbonado (depende de tablero-y-cable)
  - [x] 7.1 Crear `components/visual/TarjetaAbonado.tsx`: tarjeta de entrada con letra de máquina de escribir (Special Elite) para escribir el nombre, muestra de color de cable, botón de latón y pie
    - _Requisitos: 8.1, 8.2, 14.2, 14.5_
  - [x] 7.2 Conectar `components/TarjetaAbonado.tsx` con foco visible, etiqueta accesible y envío con Enter, manteniendo `alConfirmar`, 30 caracteres, recorte del nombre y foco inicial
    - _Requisitos: 8.3, 8.4, 12.1, 12.3, 2.2_

- [x] 8. Motor de sonido (depende de tablero-y-cable)
  - [x] 8.1 Crear el módulo en `lib/` que precarga y decodifica con Web Audio los archivos de `public/sonidos/` (`enchufar`, `desenchufar`, `conexion`, `timbre`, `ambiente`) y los reproduce desde `onSonido` (`rebote` más grave y suave); omite archivos ausentes y funciona en silencio sin Web Audio
    - _Requisitos: 10.1, 10.2, 10.3, 10.4, 10.5, 10.10, 10.11, 10.12, 10.13_
  - [x] 8.2 El clic de enchufar suena en menos de 50 ms (buffers ya decodificados, sin decodificar al reproducir); test de Vitest con `AudioContext` simulado
    - _Requisitos: 10.6_
  - [x] 8.3 El ambiente va en bucle a volumen muy bajo (ganancia 0,05), empieza tras el primer gesto del usuario y tiene un botón (`role="switch"`, "Sonido ambiente") para apagarlo; apagarlo no afecta a los sonidos de acción
    - _Requisitos: 11.1, 11.2, 11.3, 11.4, 11.5, 11.6, 11.7_
  - [x] 8.4 El timbre suena cuando alguien entra en tu party (por diferencia entre estados de `EstadoTablero`, sin timbre por quienes ya estaban); `conexion` suena al entrar tú. Con tests de Vitest
    - _Requisitos: 10.7, 10.8, 10.9, 10.12_

- [x] 9. Montaje final (depende de tablero-y-cable)
  - [x] 9.1 Sustituir los estilos provisionales de `tablero-y-cable` por las piezas de `components/visual/`, sin cambiar su comportamiento ni sus eventos; conservar `aria-label`, rol y `tabIndex` de las clavijas; un único cable (el propio)
    - _Requisitos: 2.1, 2.2, 2.3, 2.4, 2.5, 5.1, 5.2, 12.4, 12.6, 1.5_
  - [x] 9.2 Añadir la repisa con pasacables, la clavija macho en reposo y el interruptor de ambiente; conectar el sonido en `app/page.tsx` sin cambiar `onEnchufar` ni `onDesenchufar`
    - _Requisitos: 3.6, 6.6, 10.3, 10.4, 10.5, 10.13, 11.4_
  - [x] 9.3 Revisar que se ve bien a 1280 px y a 1920 px: Escena de 1280×800 escalada y centrada, sin barras de desplazamiento y en un único SVG
    - _Requisitos: 13.1, 13.2, 13.3, 13.4, 13.5, 13.6_

- [x] 10. Repaso de accesibilidad
  - [x] 10.1 Recorrer todo el tablero solo con teclado (Tab, Enter, Escape) y comprobar el anillo de foco de latón
    - _Requisitos: 12.1, 12.2, 12.6_
  - [x] 10.2 Comprobar los contrastes de placas, tarjeta y botones
    - _Requisitos: 12.3_
  - [x] 10.3 Arreglar lo que falle (incluye ocultar a los lectores los elementos decorativos y comprobar que el estado no depende solo del color)
    - _Requisitos: 12.5, 12.7_

## Notes

- Dependen de `tablero-y-cable`: las tareas 6, 7, 8 y 9.
- Los valores de `tokens.css` marcados como "estimado" no se pudieron leer en Figma y se ajustan a ojo.
- El test `lib/cuerda.property.test.ts` (propiedad 9) falla y pertenece a `tablero-cable`; esta spec no toca `lib/cuerda.ts`.
- Si Figma y `estilo-1929.md` chocan, manda Figma y se avisa.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "6.1"] },
    { "id": 1, "tasks": ["1.2", "2.1", "2.2", "3.1", "4.1", "5.1", "6.2", "7.1", "8.1"] },
    { "id": 2, "tasks": ["2.3", "3.2", "3.3", "4.2", "5.2", "6.3", "7.2", "8.2", "8.3", "8.4"] },
    { "id": 3, "tasks": ["6.4", "9.1"] },
    { "id": 4, "tasks": ["9.2"] },
    { "id": 5, "tasks": ["9.3"] },
    { "id": 6, "tasks": ["10.1", "10.2"] },
    { "id": 7, "tasks": ["10.3"] }
  ]
}
```
