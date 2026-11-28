# Implementation Plan: Tablero y Cable

## Overview

Implementation language: TypeScript (React + SVG, Vitest, fast-check, Playwright), as used in the design. The plan first aligns the shared contract, then builds the pure logic in `lib/` (lamp/pilot derivation, coordinate conversion, drop decision), then the presentational components, then the `Tablero` orchestration, and finally wires everything into `app/page.tsx`. Pure logic is tested close to where it is implemented.

## Tasks

- [x] 1. Align existing code with the shared contract in `lib/tipos.ts`
  - [x] 1.1 Update `config/lineas.ts` to the `fila`/`columna` shape
    - Replace `posicion: { fila, columna }` with top-level `fila` and `columna` on each Linea
    - Fix any consumer that read `posicion`
    - _Requirements: 1.1, 1.2_

  - [x] 1.2 Update `lib/centralita.ts` to the nested `EstadoTablero` shape
    - Read and write through `estado.lineas[id]` with `{ abonados: Abonado[]; alguienHabla: boolean }`
    - Build or look up an `Abonado` from the identity in `aplicarMensaje`
    - Keep the guard that ignores messages for unknown Lineas
    - _Requirements: 6.1, 6.2, 6.3, 7.6_

  - [ ]* 1.3 Write unit tests for `aplicarMensaje`
    - Cover each `MensajeCentralita` variant against the `{ lineas }` shape
    - Cover the unknown-linea guard
    - _Requirements: 6.1, 6.2, 6.3_

- [ ] 2. Implement pure Tablero logic in `lib/`
  - [ ] 2.1 Create `lib/estado.ts` with `lamparaDeLinea` and `pilotosDeLinea`
    - Treat a missing `EstadoLinea` as empty (`apagada`, 0 pilotos)
    - Pilotos are `min(abonados.length, 4)`
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 2.4_

  - [ ]* 2.2 Write property test for lamp mapping
    - **Property 6: Lamp state is a pure function of occupancy and speech**
    - **Validates: Requirements 2.4, 6.1, 6.2, 6.3**

  - [ ]* 2.3 Write property test for piloto count
    - **Property 7: Piloto count tracks occupancy up to 4**
    - **Validates: Requirements 6.4**

  - [ ] 2.4 Add `centroClavija` and `convertirCoordenadas` to `lib/cuerda.ts`
    - `centroClavija(linea)` reads `linea.fila` / `linea.columna`
    - `convertirCoordenadas` scales client coordinates through the bounding rect into Tablero space (1280x720)
    - _Requirements: 1.2, 3.2, 8.8_

  - [ ]* 2.5 Write property test for coordinate conversion
    - **Property 15: Coordinate conversion scales pointer position into Tablero space**
    - **Validates: Requirements 3.2**

  - [ ] 2.6 Create `lib/suelta.ts` with the pure `manejarSuelta` decision function
    - Return `sin_cambio`, `enchufar`, `desenchufar` or `rechazado` (capacidad) using `clavijaCercana` and the `estado` occupancy
    - Export the `ResultadoSuelta` type
    - _Requirements: 3.5, 3.6, 4.1, 4.2, 4.3, 4.4, 4.5_

  - [ ]* 2.7 Write property test for single plugged Linea
    - **Property 1: At most one plugged Linea at a time**
    - **Validates: Requirements 4.1**

  - [ ]* 2.8 Write property test for switching lines
    - **Property 2: Switching lines unplugs before plugging**
    - **Validates: Requirements 4.2**

  - [ ]* 2.9 Write property test for dropping on the current Linea
    - **Property 3: Dropping on the current Linea is a no-op**
    - **Validates: Requirements 4.3**

  - [ ]* 2.10 Write property test for dragging away
    - **Property 4: Dragging away unplugs and returns to the Repisa**
    - **Validates: Requirements 3.6, 4.4**

  - [ ]* 2.11 Write property test for capacity rejection
    - **Property 5: Capacity rejection**
    - **Validates: Requirements 4.5**

- [ ] 3. Test the existing rope and snap logic
  - [ ]* 3.1 Write property test for fixed endpoints
    - **Property 8: Cuerda endpoints stay fixed**
    - **Validates: Requirements 8.1**

  - [ ]* 3.2 Write property test for bounded sag
    - **Property 9: Cuerda settles with bounded sag**
    - **Validates: Requirements 8.2**

  - [ ]* 3.3 Write property test for segment length
    - **Property 10: Segment length stays within the rest length**
    - **Validates: Requirements 8.3**

  - [ ]* 3.4 Write property test for nearest Clavija
    - **Property 11: `clavijaCercana` returns the minimal-distance Clavija within radius**
    - **Validates: Requirements 9.1, 9.3**

  - [ ]* 3.5 Write property test for out-of-range snap
    - **Property 12: `clavijaCercana` returns null when nothing is in range**
    - **Validates: Requirements 9.2**

  - [ ]* 3.6 Write property test for path structure
    - **Property 13: `caminoSvg` structure matches point count**
    - **Validates: Requirements 9.4, 9.5**

- [ ] 4. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 5. Implement presentational components
  - [ ] 5.1 Update `components/Lampara.tsx`
    - Amber soft blink for `hablando` via CSS keyframes
    - Steady lamp under `prefers-reduced-motion`
    - Colors only through CSS variables
    - _Requirements: 6.6, 6.7, 10.1_

  - [ ] 5.2 Update `components/Cable.tsx`
    - Two shadow passes (contact and distant) beneath the cable layers
    - Five stacked paths: 7 px outline, 5.2 px base, 3 px highlight, 1.2 px sheen, dashed braid `0.9 1.9`
    - Vertical exit from the plug and darkening under the Repisa grommet
    - `reducido` prop disables sway
    - _Requirements: 8.4, 8.5, 8.6, 6.7, 10.1_

  - [ ] 5.3 Update `components/Clavija.tsx`
    - Render name, occupancy, Lampara, Pilotos and socket from top to bottom
    - `role="button"`, `tabIndex={0}`, `aria-label` with the name and "abonado"/"abonados" pluralization
    - Enter/Space and double-click call `alActivar`
    - `:focus-visible` ring using the amber token
    - _Requirements: 1.3, 5.1, 5.2, 5.4, 5.5, 5.6, 6.4, 10.1_

  - [ ]* 5.4 Write property test for `aria-label`
    - **Property 14: `aria-label` names the Linea and pluralizes correctly**
    - **Validates: Requirements 5.5**

- [ ] 6. Implement the Tablero orchestration
  - [ ] 6.1 Rework the structure of `components/Tablero.tsx`
    - Props: `nombre`, `estado`, `eventos?` (merged over no-op defaults), `abonadoId`
    - Derive `lineaActual` from `estado` instead of keeping it as state
    - SVG with viewBox 1280x720 scaled to container width, `touch-action: none`, `<title>Centralita de {nombre}`
    - 3x2 grid using `centroClavija`; render `<Cable>` before the Clavijas so it sits beneath name plates
    - Rest label "Tu cable · arrástralo a una clavija" and a polite live region with the current Linea name
    - Use `lamparaDeLinea` and `pilotosDeLinea` for each Clavija
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 2.1, 2.2, 2.3, 2.4, 3.8, 7.6, 7.7, 8.7, 10.3, 10.4_

  - [ ] 6.2 Implement pointer drag and rope loop
    - Pointer down on the Extremo starts the drag; move converts coordinates via `convertirCoordenadas`
    - One `requestAnimationFrame` loop advances the Cuerda with the Repisa as origin and the Extremo as end
    - Release, cancel and leave all call the same `soltar()` path using the last known position
    - Pass `reducido` from `prefers-reduced-motion` to Cable
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 6.7_

  - [ ] 6.3 Implement drop handling, keyboard and events
    - Call `manejarSuelta` and emit `onDesenchufar` before `onEnchufar`, with `onSonido("enchufar"/"desenchufar")`
    - Rejection returns the Extremo to its previous position and emits `onSonido("rebote")`
    - Enter/Space/double-click on a Clavija reuse the same drop path; Escape unplugs and returns the Extremo to the Repisa
    - Move the Extremo optimistically until `estado` updates
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 5.2, 5.3, 5.6, 7.1, 7.2, 7.3, 7.4, 7.5_

  - [ ]* 6.4 Write property test for the SVG title
    - **Property 16: SVG title names the owner**
    - **Validates: Requirements 10.3**

  - [ ]* 6.5 Write property test for the live region
    - **Property 17: Live region announces the current Linea**
    - **Validates: Requirements 10.4**

  - [ ]* 6.6 Write unit tests for event and keyboard wiring
    - Enter/Space/Escape/double-click produce the same transitions as pointer actions
    - `onEnchufar`/`onDesenchufar` called once per transition with the right id; matching `onSonido`
    - No-op defaults when `eventos` is omitted
    - _Requirements: 5.2, 5.3, 5.6, 7.1, 7.2, 7.3, 7.4, 7.7_

- [ ] 7. Integration and wiring
  - [ ] 7.1 Wire the Tablero into `app/page.tsx`
    - Pass `nombre`, `estado` and `abonadoId`, with `estado` built from the `{ lineas }` shape
    - Leave `eventos` to the voz-y-presencia spec (no-op defaults)
    - _Requirements: 7.6, 7.7_

  - [ ]* 7.2 Write Playwright test for drag to a Clavija
    - Drag the Cable from the Repisa to a Clavija and verify `onEnchufar` is called with that Linea id
    - _Requirements: 9.7_

- [ ] 8. Final checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- `manejarSuelta` lives in `lib/suelta.ts` (not inside `Tablero.tsx`) so it stays pure and testable
- Not covered by automated tests: visual fidelity (8.4-8.6), grid layout and scaling (1.2, 1.4), contrast (10.2), and the 100 ms update timing (6.5)

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "2.1", "2.4"] },
    { "id": 1, "tasks": ["1.2", "2.2", "2.6", "5.1", "5.2"] },
    { "id": 2, "tasks": ["1.3", "2.3", "2.5", "2.7", "5.3"] },
    { "id": 3, "tasks": ["2.8", "3.1", "5.4"] },
    { "id": 4, "tasks": ["2.9", "3.2"] },
    { "id": 5, "tasks": ["2.10", "3.3"] },
    { "id": 6, "tasks": ["2.11", "3.4"] },
    { "id": 7, "tasks": ["3.5"] },
    { "id": 8, "tasks": ["3.6"] },
    { "id": 9, "tasks": ["4"] },
    { "id": 10, "tasks": ["6.1"] },
    { "id": 11, "tasks": ["6.2"] },
    { "id": 12, "tasks": ["6.3"] },
    { "id": 13, "tasks": ["6.4", "7.1"] },
    { "id": 14, "tasks": ["6.5", "7.2"] },
    { "id": 15, "tasks": ["6.6"] },
    { "id": 16, "tasks": ["8"] }
  ]
}
```
