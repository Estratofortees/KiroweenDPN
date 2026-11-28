# Plan de implementación: aspecto-centralita

Cada tarea es pequeña y se ejecuta por separado. Las piezas visuales se construyen primero aisladas (solo props). Las tareas de conexión (11 a 14) dependen de que `tablero-cable` termine sus tareas 5 y 6 (componentes y orquestación del Tablero). Las marcadas con `*` son pruebas opcionales.

Nota sobre alias: los componentes de `components/` importan las piezas visuales con alias (`LamparaVisual`, `ClavijaVisual`, etc.) para evitar choques de nombre.

## Tareas

- [ ] 1. Medir Figma y fijar valores pendientes
  - Con el power de Figma, leer `get_metadata` y `get_design_context` de la pantalla 3 (`19:409`), de los componentes (Lámpara, Clavija, Placa, Puesto, Pilotos, Clavija macho) y de la pantalla 1 (`29:3825`).
  - Anotar en `design.md` los valores marcados ⚑: tonos oscuro y brillo de verde, azul y mostaza, sombras, espaciados de la rejilla, tamaños de tipografía, coordenadas exactas de clavijas y pasacables.
  - Calcular el contraste de placas, tarjeta y texto sobre madera y anotar los ratios.
  - _Requisitos: 1.2, 1.3, 12.3_

- [ ] 2. Añadir los tokens
  - [ ] 2.1 Reescribir `styles/tokens.css` con colores, tipografías, espaciados, radio, medidas y sombras; dejar los nombres provisionales como alias
    - _Requisitos: 1.1, 1.2, 1.3, 1.6_
  - [ ] 2.2 Añadir a `estilo-1929.md` los tokens nuevos y cambiar el foco de ámbar a latón claro
    - _Requisitos: 1.4, 12.1_
  - [ ] 2.3 Cargar Playfair Display, Special Elite e IBM Plex Sans con `next/font` en `app/layout.tsx` y exponerlas como variables CSS
    - _Requisitos: 1.7, 14.5_
  - [ ] 2.4 Crear `styles/animaciones.css` con los `@keyframes` (parpadeo, rebote, balanceo) y el bloque `prefers-reduced-motion`; importarlo en `app/layout.tsx`
    - _Requisitos: 9.1, 9.2, 9.4_
  - [ ]* 2.5 Escribir un test de Vitest que calcule el contraste de los pares de tokens texto/fondo y falle por debajo de AA
    - _Requisitos: 12.3_

- [ ] 3. Fondo y panel
  - [ ] 3.1 Crear `components/visual/PanelMadera.tsx`: moldura de nogal, marco interior de latón, cuatro tornillos, grano solo en la madera
    - _Requisitos: 3.1, 14.2_
  - [ ] 3.2 Crear `components/visual/Repisa.tsx`: cuero con pespunte, barra de latón y pasacables (fondo, labio y sombra), con hueco para la tarjeta mini y el interruptor de ambiente
    - _Requisitos: 3.6, 14.2_

- [ ] 4. Placa de latón
  - Crear `components/visual/PlacaLaton.tsx` con tornillos, degradado liso, `texto` en Playfair y ajuste para nombres de hasta 24 caracteres.
  - _Requisitos: 3.4, 3.5, 12.3, 14.2_

- [ ] 5. Lámpara
  - [ ] 5.1 Crear `components/visual/Lampara.tsx` con los estados `apagada`, `encendida` y `hablando`; `hablando` lleva anillo de halo y filamento
    - _Requisitos: 4.1, 4.2, 4.3, 4.4_
  - [ ] 5.2 Aplicar el parpadeo del halo con la animación de `animaciones.css`; con movimiento reducido el halo queda fijo y con anillo
    - _Requisitos: 9.1, 9.4, 9.5_

- [ ] 6. Pilotos
  - Crear `components/visual/PilotoAbonado.tsx` con `cantidad` y `maximo` (por defecto 4): disco relleno si está encendido, contorno hueco si está libre.
  - _Requisitos: 4.5, 4.6_

- [ ] 7. Clavija
  - [ ] 7.1 Crear `components/visual/Clavija.tsx` con las variantes `normal`, `foco` y `enchufada`, y el disco de latón con el número
    - _Requisitos: 6.1, 6.2, 6.3, 6.5_
  - [ ] 7.2 Añadir la animación de rebote al pasar a `enchufada`, desactivada con movimiento reducido
    - _Requisitos: 6.4, 9.4_
  - [ ] 7.3 Añadir la variante clavija macho (vástago de latón, anillo negro, muelle) con halo para el reposo
    - _Requisitos: 6.6_

- [ ] 8. Cable trenzado
  - [ ] 8.1 Crear `lib/geometriaCable.ts` con `holgura(puntos)` y `desplazamientoSombra(puntos, maximo)`
    - _Requisitos: 7.5, 7.6, 7.8_
  - [ ]* 8.2 Escribir tests de Vitest: holgura 0 en los extremos, máxima en el punto más bajo, desplazamiento acotado, listas vacías o de un punto
    - _Requisitos: 7.5, 7.8_
  - [ ] 8.3 Crear `components/visual/CableTrenzado.tsx`: capas de borde, cuerpo, relieve, brillo y trenzado, para los cuatro colores
    - _Requisitos: 7.1, 7.2, 7.3, 7.9_
  - [ ] 8.4 Añadir al `CableTrenzado` la sombra de contacto y la lejana con el filtro de desenfoque estático
    - _Requisitos: 7.4, 7.5, 7.6_
  - [ ] 8.5 Añadir el balanceo suave sobre el grupo de sombra, sin tocar `puntos`; desactivado con movimiento reducido
    - _Requisitos: 9.2, 9.3, 9.4_

- [ ] 9. Tarjeta de abonado
  - [ ] 9.1 Crear `components/visual/TarjetaAbonado.tsx`: papel con grano, marco de cuero con esquinas de latón, Special Elite, línea de puntos, muestra de cable, botón de latón y pie
    - _Requisitos: 8.1, 8.2, 14.2_
  - [ ] 9.2 Conectar `components/TarjetaAbonado.tsx` a la pieza visual manteniendo `alConfirmar`, `maxLength={30}`, recorte del nombre, etiqueta asociada y foco inicial
    - _Requisitos: 8.3, 8.4, 2.2_

- [ ] 10. Checkpoint de piezas aisladas
  - Mostrar las piezas con datos de ejemplo en una página temporal de pruebas (no se publica), comparar con Figma y con movimiento reducido activado. Confirmar con el usuario antes de continuar.

- [ ] 11. Sonido (independiente del Tablero)
  - [ ] 11.1 Aportar los cinco `.mp3` en `public/sonidos/` (los archivos los pone el usuario)
    - _Requisitos: 10.1_
  - [ ] 11.2 Crear `lib/sonidoEventos.ts` con `sonidosPorCambio(antes, despues, miIdentity)` para `conexion` y `timbre`
    - _Requisitos: 10.7, 10.8, 10.9, 10.12_
  - [ ]* 11.3 Escribir tests de Vitest: entrar, cambiar de línea, entra otro, entro yo en sala con gente, sin cambios
    - _Requisitos: 10.7, 10.8, 10.9_
  - [ ] 11.4 Crear `lib/sonidoMotor.ts`: crear el contexto, precargar y decodificar buffers, reproducir con `AudioBufferSourceNode` y ganancia, `rebote` más grave y suave, `resume()` en el Primer_Gesto
    - _Requisitos: 10.1, 10.2, 10.5, 10.6, 10.10, 10.11_
  - [ ]* 11.5 Escribir tests de Vitest con `AudioContext` simulado: no decodifica al reproducir, omite archivos ausentes, no lanza sin Web Audio
    - _Requisitos: 10.6, 10.10, 10.11_
  - [ ] 11.6 Añadir el ambiente al motor: bucle con fundido de entrada, ganancia 0,05, no arranca antes del Primer_Gesto, apagado respetado
    - _Requisitos: 11.1, 11.2, 11.3, 11.5, 11.6_
  - [ ]* 11.7 Escribir tests del ambiente con el contexto simulado
    - _Requisitos: 11.1, 11.5, 11.6_
  - [ ] 11.8 Crear `components/ProveedorSonido.tsx`: contexto de React con `reproducir`, `ambienteActivo`, `alternarAmbiente`, y aplicación de `sonidosPorCambio` al recibir `estado`
    - _Requisitos: 10.12, 10.13, 11.7_
  - [ ] 11.9 Crear el interruptor de ambiente (`role="switch"`, `aria-checked`, etiqueta "Sonido ambiente") dentro de la repisa
    - _Requisitos: 11.4, 12.1_

- [ ] 12. Alinear la geometría con Figma (toca archivos de `tablero-cable`; avisar a su dueño)
  - Cambiar solo constantes: tamaño de la Escena a 1280×800, centros de clavija, posición del pasacables y origen del cable (`REPISA`) en `Tablero.tsx`/`lib/cuerda.ts`, según los valores de la tarea 1. Sin cambios de comportamiento.
  - _Requisitos: 13.1, 13.5, 2.2_

- [ ] 13. Conectar la Capa_Visual al Tablero (requiere tareas 5 y 6 de `tablero-cable`)
  - [ ] 13.1 `components/Lampara.tsx` usa `visual/Lampara`; `components/Clavija.tsx` usa `visual/PlacaLaton`, `visual/Lampara`, `visual/PilotoAbonado` y `visual/Clavija` y conserva rol, `tabIndex`, `aria-label` y manejadores
    - _Requisitos: 2.3, 3.3, 12.4, 12.6_
  - [ ] 13.2 `components/Cable.tsx` usa `visual/CableTrenzado` con `puntos`, `colorCable` y `reducido`; el Tablero dibuja cable antes que las placas
    - _Requisitos: 7.1, 7.7_
  - [ ] 13.3 `Tablero.tsx` incorpora `PanelMadera`, `Repisa` y la clavija macho en el extremo
    - _Requisitos: 3.1, 3.6, 6.6_
  - [ ] 13.4 Crear `components/useReducedMotion.ts` y pasar `reducido` a los componentes que lo necesiten
    - _Requisitos: 9.4, 9.6_
  - [ ] 13.5 Verificar que el estado de lámpara y pilotos se actualiza con `EstadoTablero` y que no hay cables de otros abonados
    - _Requisitos: 4.7, 5.1, 5.2, 5.3_
  - [ ] 13.6 Ejecutar las pruebas de `lib/` de `tablero-cable` y confirmar que pasan sin cambios
    - _Requisitos: 2.4_

- [ ] 14. Conectar el sonido en `app/page.tsx`
  - Envolver la app en `ProveedorSonido`, pasar `estado` e identity, y componer `eventos.onSonido` con `reproducir` sin cambiar `onEnchufar` ni `onDesenchufar`.
  - _Requisitos: 10.3, 10.4, 10.5, 10.13, 2.2_

- [ ] 15. Escena y escalado
  - [ ] 15.1 Crear `components/Escena.tsx` (contenedor que escala 1280×800 a la ventana, centrado, con fondo de escena) y la cabecera con `PlacaLaton` "CENTRALITA" y subtítulo "MADRID · 1929"
    - _Requisitos: 13.1, 13.2, 3.7_
  - [ ] 15.2 Revisar a 1280×720 y a 1920×1080 sin barras de desplazamiento; ajustar tokens si hace falta
    - _Requisitos: 13.3, 13.4, 13.6_

- [ ] 16. Accesibilidad y revisión final
  - [ ] 16.1 Aplicar el anillo de foco de latón (`:focus-visible`) a clavijas, interruptor y campos; ocultar a los lectores los elementos decorativos
    - _Requisitos: 12.1, 12.2, 12.7_
  - [ ] 16.2 Revisión manual: teclado completo, movimiento reducido, contraste, comparación con Figma
    - _Requisitos: 12.3, 12.5, 12.6, 9.4_
  - [ ]* 16.3 Capturas Playwright a 1280×720 y 1920×1080 para revisión visual
    - _Requisitos: 13.3, 13.4_
  - [ ] 16.4 Actualizar `docs/kiro-log.md` con cómo se usó Kiro en esta spec
    - _Requisitos: ninguno (convención de `structure.md`)_

- [ ]* 17. Reloj decorativo de la cabecera (opcional, números romanos con IIII)
  - _Requisitos: 3.8_
