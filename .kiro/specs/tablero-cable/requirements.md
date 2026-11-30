# Requirements Document

## Introduction

This spec covers the switchboard (Tablero) and the user's cable (Cable) of the Centralita app, a web voice-room app whose only interface is a manual 1929 telephone switchboard. It is the first of three specs that share the contract in `lib/tipos.ts` (`tablero-cable`, `voz-y-presencia`, `aspecto-centralita`).

In scope: the six-line board layout, the user's own cable and its rope physics, dragging and snapping the cable to a plug, keyboard operation, lamps and occupancy driven by `EstadoTablero`, and the events the board emits (`onEnchufar`, `onDesenchufar`, `onSonido`).

Out of scope: LiveKit audio and presence (`voz-y-presencia`), visual finish, fonts, textures and sound files (`aspecto-centralita`), and the subscriber card.

Note: the current code and the shared contract differ in places (for example `Linea` declares `fila`/`columna` while `config/lineas.ts` uses `posicion`, and `EstadoTablero` is typed as `{ lineas: ... }` while `lib/centralita.ts` treats it as a flat record). These requirements follow the intent of the contract. Resolving the differences requires agreement of the three specs, as the contract steering file states.

## Glossary

- **Tablero**: The React SVG component that renders the switchboard with all Clavijas and the user's Cable.
- **Linea**: A configured voice room ("party") defined in `config/lineas.ts` with an id, name, room, capacity and grid position.
- **Clavija**: The socket on the Tablero that represents one Linea and accepts the user's Cable.
- **Lampara**: The indicator above a Clavija with three states: `apagada`, `encendida`, `hablando`.
- **Piloto**: A small indicator on a Clavija, one per person in the Linea, from 0 to 4.
- **Cable**: The user's own cord, drawn from the Repisa to the Extremo.
- **Extremo**: The movable plug end of the Cable.
- **Repisa**: The brass shelf at the bottom of the Tablero where the Cable rests when unplugged.
- **Cuerda**: The Verlet rope simulation in `lib/cuerda.ts` that computes the Cable shape.
- **Radio_Encaje**: The snap distance, 40 px (`RADIO_ENCAJE_PX`), measured in Tablero coordinates.
- **Enchufar**: Connecting the Cable to a Clavija.
- **Desenchufar**: Disconnecting the Cable from a Clavija and returning it to the Repisa.
- **EstadoTablero**: The shared state, per Linea, of the people inside and who is speaking, received by the Tablero.
- **Eventos_Tablero**: The callbacks `onEnchufar`, `onDesenchufar` and `onSonido` emitted by the Tablero.
- **Usuario**: The person using the Tablero in the browser.

## Requirements

### Requirement 1: Render the Switchboard

**User Story:** As a user, I want to see all the lines as a switchboard, so that I can choose which party to join.

#### Acceptance Criteria

1. THE Tablero SHALL render one Clavija for each Linea defined in `config/lineas.ts`.
2. THE Tablero SHALL arrange the Clavijas in a grid of 3 columns by 2 rows that fills the Tablero panel.
3. THE Tablero SHALL render, for each Clavija, the Linea name, the occupancy, the Lampara, the Pilotos and the plug socket, in that order from top to bottom.
4. THE Tablero SHALL scale its SVG content to fit its container while preserving the 1280 by 800 aspect ratio. (Changed from 1280 by 720 to match the 1280×800 Escena of aspecto-centralita, Requisito 13.)
5. THE Tablero SHALL present the Clavijas as the only means of choosing a Linea, without menus, room lists or buttons.

### Requirement 2: Rest State of the Cable

**User Story:** As a user, I want my cable to rest on the shelf when I am not in a party, so that I know I am disconnected and where to grab it.

#### Acceptance Criteria

1. WHEN the Tablero is first displayed, THE Tablero SHALL place the Extremo at the Repisa position.
2. THE Tablero SHALL draw only the Cable of the Usuario.
3. WHILE the Cable rests on the Repisa, THE Tablero SHALL display the label "Tu cable · arrástralo a una clavija".
4. WHILE the Cable is not plugged into any Clavija, THE Tablero SHALL show the Lampara of every Clavija according to EstadoTablero only.

### Requirement 3: Drag and Snap the Cable

**User Story:** As a user, I want to drag my cable with the pointer, so that I can plug it into a line.

#### Acceptance Criteria

1. WHEN the Usuario presses the pointer on the Extremo, THE Tablero SHALL start a drag.
2. WHILE a drag is active, THE Tablero SHALL move the Extremo to the pointer position converted to Tablero coordinates.
3. WHILE a drag is active, THE Cuerda SHALL be advanced once per animation frame with the Repisa as fixed origin and the Extremo as fixed end.
4. WHEN the Usuario releases the pointer, THE Tablero SHALL end the drag.
5. WHEN a drag ends and the Extremo lies within the Radio_Encaje of at least one Clavija, THE Tablero SHALL plug the Cable into the nearest of those Clavijas and place the Extremo at its center.
6. WHEN a drag ends and the Extremo lies farther than the Radio_Encaje from every Clavija, THE Tablero SHALL return the Extremo to the Repisa.
7. WHEN the pointer is cancelled or leaves the Tablero during a drag, THE Tablero SHALL end the drag as if the pointer had been released at the last known position.
8. THE Tablero SHALL disable browser touch panning on its SVG so that touch drags move the Cable.

### Requirement 4: One Cable, One Party

**User Story:** As a user, I want to be in only one party at a time, so that the rules of the switchboard are clear.

#### Acceptance Criteria

1. THE Tablero SHALL keep at most one Cable plugged into at most one Clavija at any time.
2. WHEN the Usuario plugs the Cable into a Clavija while the Cable is plugged into a different Clavija, THE Tablero SHALL emit `onDesenchufar` for the previous Linea before emitting `onEnchufar` for the new Linea.
3. WHEN the Usuario drops the Cable on the Clavija it is already plugged into, THE Tablero SHALL keep the Cable plugged in and emit neither `onEnchufar` nor `onDesenchufar`.
4. WHEN the Usuario starts dragging a plugged Cable and drops it farther than the Radio_Encaje from every Clavija, THE Tablero SHALL emit `onDesenchufar` for the previous Linea and return the Extremo to the Repisa.
5. IF the Linea of a target Clavija already holds a number of people equal to its `capacidad`, THEN THE Tablero SHALL reject the plug, return the Extremo to its previous position and emit `onSonido("rebote")`.

### Requirement 5: Keyboard Operation

**User Story:** As a user, I want to operate the switchboard with the keyboard, so that I can use it without a pointer.

#### Acceptance Criteria

1. THE Tablero SHALL make each Clavija focusable with the Tab key.
2. WHEN a Clavija has focus and the Usuario presses Enter or Space, THE Tablero SHALL plug the Cable into that Clavija with the same effects as a pointer drop on it.
3. WHEN a Clavija has focus and the Usuario presses Escape while the Cable is plugged into any Clavija, THE Tablero SHALL unplug the Cable and return the Extremo to the Repisa.
4. WHEN a Clavija has focus, THE Tablero SHALL show a visible focus ring of the light brass token (`--foco-anillo`) around that Clavija. (Changed from amber: amber is the lamp colour, see estilo-1929.md.)
5. THE Tablero SHALL give each Clavija an `aria-label` containing the Linea name and the number of people in the Linea, using the singular "abonado" for 1 and the plural "abonados" otherwise.
6. WHEN the Usuario double-clicks a Clavija, THE Tablero SHALL plug the Cable into that Clavija with the same effects as a pointer drop on it.

### Requirement 6: Lamps and Pilots

**User Story:** As a user, I want the lamps and pilots to show who is in each line, so that I can read the state of the board without text.

#### Acceptance Criteria

1. WHEN EstadoTablero lists no people for a Linea, THE Lampara of that Linea SHALL be `apagada`.
2. WHEN EstadoTablero lists at least one person and nobody speaking for a Linea, THE Lampara of that Linea SHALL be `encendida`.
3. WHEN EstadoTablero lists at least one person speaking in a Linea, THE Lampara of that Linea SHALL be `hablando`.
4. THE Tablero SHALL display one Piloto per person in a Linea, up to a maximum of 4 Pilotos.
5. WHEN EstadoTablero changes, THE Tablero SHALL update every Lampara, Piloto and occupancy figure within 100 ms of receiving the new state.
6. WHILE the Lampara is `hablando`, THE Tablero SHALL animate it with a soft amber blink.
7. WHILE the user prefers reduced motion, THE Tablero SHALL display a `hablando` Lampara as steady and the Cable without sway.

### Requirement 7: Events Emitted by the Tablero

**User Story:** As a developer of the other specs, I want the Tablero to emit well-defined events, so that voice, presence and sound can react to the cable.

#### Acceptance Criteria

1. WHEN the Cable becomes plugged into a Clavija, THE Tablero SHALL call `onEnchufar` once with the `LineaId` of that Clavija.
2. WHEN the Cable becomes unplugged from a Clavija, THE Tablero SHALL call `onDesenchufar` once with the `LineaId` of that Clavija.
3. WHEN the Cable becomes plugged, THE Tablero SHALL call `onSonido("enchufar")`.
4. WHEN the Cable becomes unplugged, THE Tablero SHALL call `onSonido("desenchufar")`.
5. THE Tablero SHALL play no audio itself and SHALL request every sound only through `onSonido`.
6. THE Tablero SHALL receive EstadoTablero as an input and SHALL NOT open network connections or call LiveKit directly.
7. WHERE the `voz-y-presencia` spec has not yet connected the callbacks, THE Tablero SHALL operate with no-op handlers.

### Requirement 8: Cable Rope Physics and Drawing

**User Story:** As a user, I want the cable to move like a taut real cord, so that the switchboard feels physical.

#### Acceptance Criteria

1. THE Cuerda SHALL keep its first point exactly at the origin and its last point exactly at the end after every simulation step.
2. WHEN the origin and end are held fixed for 100 steps, THE Cuerda SHALL settle with its middle point below the straight line between origin and end, by a sag no greater than 10% of the origin-to-end distance.
3. THE Cuerda SHALL limit each segment length to the rest length set by the Repisa counterweight on every step: the current origin-to-end distance, plus a 1% slack scaled by the squared horizontal share of the span (no slack when the cord is vertical), divided by the number of segments. (Changed from "1.1 times the initial distance": a cord 10% longer than its span always sags 19-23%, which contradicts 8.2.)
4. THE Cable SHALL be drawn with a granate-to-colored multi-layer stroke made of a 7 px dark outline, a 5.2 px base, a 3 px highlight band, a 1.2 px sheen and a dashed braid pattern `0.9 1.9`.
5. THE Cable SHALL be drawn with a contact shadow near the plug and a distant shadow that diffuses downward.
6. THE Cable SHALL leave the plug vertically and enter the Repisa grommet, fading darker under the brass lip.
7. THE Cable SHALL be drawn beneath the name plates so that the Cable never covers Clavija name text.
8. THE Cuerda module SHALL be pure logic with no dependency on React or the DOM.

### Requirement 9: Tested Rope and Snap Logic

**User Story:** As a developer, I want the rope and snap logic to be correct and tested, so that the board behaves reliably.

#### Acceptance Criteria

1. THE function `clavijaCercana` SHALL return the id of the nearest Clavija whose distance to the Extremo is less than or equal to the Radio_Encaje.
2. THE function `clavijaCercana` SHALL return null when every Clavija is farther than the Radio_Encaje from the Extremo.
3. FOR ALL sets of Clavijas and any Extremo, the id returned by `clavijaCercana` SHALL be the id of a Clavija whose distance is minimal among all Clavijas (metamorphic property).
4. THE function `caminoSvg` SHALL produce an empty string for an empty list of points and a path starting with `M` followed by `L` commands for each remaining point otherwise.
5. FOR ALL non-empty lists of points, the number of `L` commands in the path produced by `caminoSvg` SHALL equal the number of points minus 1.
6. THE project SHALL include Vitest unit tests for `crearCuerda`, `pasoCuerda`, `clavijaCercana` and `caminoSvg`.
7. THE project SHALL include a Playwright test that drags the Cable from the Repisa to a Clavija and verifies that `onEnchufar` is called with that Linea id.

### Requirement 10: Accessibility

**User Story:** As a user with accessibility needs, I want the board to be legible and usable, so that I can read and operate it.

#### Acceptance Criteria

1. THE Tablero SHALL use color values only through the CSS variables defined in the 1929 style steering file.
2. THE Tablero SHALL meet WCAG AA contrast for all text.
3. THE Tablero SHALL expose its SVG with a title naming the switchboard owner using the format "Centralita de {nombre}".
4. THE Tablero SHALL announce each change of Linea of the Usuario through a polite live region containing the Linea name.
