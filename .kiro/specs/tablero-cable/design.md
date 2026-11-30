# Design Document

## Overview

The Tablero is a self-contained React/SVG component that renders a 1929 telephone switchboard: six Clavijas in a 3×2 grid plus the user's own Cable. It owns no network state: it receives `EstadoTablero` as a prop and emits `onEnchufar`, `onDesenchufar` and `onSonido` through `EventosTablero`. All rope physics live in `lib/cuerda.ts`, a pure module with no React or DOM dependency, already partially implemented and unit-tested.

This design closes the gap between the current prototype (`components/Tablero.tsx`, `Clavija.tsx`, `Cable.tsx`, `Lampara.tsx`, `lib/cuerda.ts`) and the requirements: drag/snap with capacity rejection, keyboard operation, accessible labeling, lamp/pilot rendering driven strictly by `EstadoTablero`, and the multi-layer cable drawing. It also resolves the two naming/shape mismatches the requirements note between `lib/tipos.ts` and the current code (`fila`/`columna` vs `posicion`, and the flat vs `{ lineas }` shape of `EstadoTablero`) by adopting the contract in `lib/tipos.ts` as written and updating `config/lineas.ts` and `lib/centralita.ts` to match it, since the contract note states the shared contract wins and the other two specs depend on it unchanged.

Out of scope, per requirements: LiveKit audio/presence wiring (beyond calling the provided callbacks), visual/texture/font polish beyond the token values already in `styles/tokens.css` and `estilo-1929.md`, and the subscriber card.

## Architecture

```mermaid
flowchart TD
    Page["app/page.tsx"] -->|EstadoTablero, EventosTablero| Tablero
    Tablero --> Clavija1["Clavija x6"]
    Tablero --> Cable["Cable (SVG path)"]
    Tablero --> Lampara["Lampara x6 (inside Clavija)"]
    Tablero -->|puntos| Cuerda["lib/cuerda.ts (pure)"]
    Clavija1 -->|alActivar/aria| Tablero
    Tablero -->|onEnchufar / onDesenchufar / onSonido| Consumer["voz-y-presencia (future)"]
```

- **Tablero** (`components/Tablero.tsx`): owns drag state, the Cuerda instance, the plugged-in LineaId, and the animation-frame loop. Converts pointer/keyboard input into calls to pure helper functions in `lib/cuerda.ts`, then emits events.
- **Clavija** (`components/Clavija.tsx`): presentational + focusable; renders name plate, occupancy, Lampara, Pilotos, socket; forwards activation (click, dblclick, Enter/Space) to Tablero.
- **Cable** (`components/Cable.tsx`): presentational; renders the multi-layer stroked path from `puntos`.
- **Lampara** (`components/Lampara.tsx`): presentational; maps `EstadoLampara` to fill/animation.
- **lib/cuerda.ts**: pure Verlet rope (`crearCuerda`, `pasoCuerda`), snap lookup (`clavijaCercana`), path builder (`caminoSvg`). No changes to the simulation algorithm are required by this design; `clavijaCercana`'s metamorphic property (9.3) is already satisfied by its linear-scan-with-shrinking-radius implementation, which is kept.
- **config/lineas.ts**: static Linea definitions, updated to the `fila`/`columna` shape from `lib/tipos.ts`.
- **lib/tipos.ts**: shared contract, unchanged by this spec except where noted.

### Why a single component owns drag + simulation

Keeping drag state, the Cuerda ref, and the RAF loop inside Tablero (rather than splitting into hooks across files) matches the current structure and keeps the only two pieces of mutable, frame-driven state (`cuerda.current`, `objetivo.current`) colocated with the single `requestAnimationFrame` loop that touches them. A custom hook `useCuerda` is still extracted (see below) purely to keep `Tablero.tsx` readable, but it has no independent lifecycle.

## Components and Interfaces

### Tablero

```ts
interface TableroProps {
  nombre: string;                 // for the <title> and aria live region
  estado: EstadoTablero;           // source of truth for lamps/pilots/occupancy
  eventos?: Partial<EventosTablero>; // defaults to no-ops (Req 7.7)
  abonadoId: string;                // the Usuario's own identity, to find "me" in estado
}
```

Internal state:
- `extremo: Punto` — current rendered plug end position (render-driving; mirrors `objetivoRef.current` after each committed frame).
- `arrastrando: boolean`
- `lineaActual: LineaId | null` — derived from `estado` by finding which linea's `abonados` contains `abonadoId`, not kept as independent state. This guarantees the Cable's plugged status can never disagree with `EstadoTablero` (Req 2.4, 6.1-6.3).
- `cuerdaRef: Cuerda`, `objetivoRef: Punto` — mutable refs driving the RAF loop, per existing pattern.

Key internal functions (pure where possible, extracted for testability):

```ts
// lib/cuerda.ts additions — pure, unit-testable
function centroClavija(linea: Linea): Punto
function convertirCoordenadas(evento: { clientX: number; clientY: number }, rect: DOMRect, ancho: number, alto: number): Punto
```

```ts
// components/Tablero.tsx — orchestration
function manejarSuelta(extremoActual: Punto, lineaOrigen: LineaId | null): ResultadoSuelta
```

`manejarSuelta` is the pure decision function for Requirement 4 and 9: given the current extremo and the line the cable was plugged into (if any), plus `estado` for capacity checks, it returns a discriminated result:

```ts
type ResultadoSuelta =
  | { tipo: "sin_cambio" }                              // dropped on same clavija (4.3)
  | { tipo: "enchufar"; linea: LineaId; centro: Punto }  // new plug, possibly replacing old (4.2)
  | { tipo: "desenchufar" }                               // dropped away from all clavijas (4.4)
  | { tipo: "rechazado"; motivo: "capacidad" };            // target full (4.5)
```

Tablero's pointer/keyboard handlers call `manejarSuelta`, then:
- translate the result into `onEnchufar`/`onDesenchufar`/`onSonido` calls (never both enchufar+desenchufar reversed — Req 4.2 orders desenchufar before enchufar),
- update `objetivoRef`/`extremo` accordingly,
- leave `lineaActual` to be recomputed from the next `estado` prop update coming from the parent/voz-y-presencia layer. Until that round-trip completes, `extremo` is optimistically moved to the target clavija's center (or back to Repisa) so the cable does not visibly snap back and forth.

### Clavija (extended)

```ts
interface ClavijaProps {
  linea: Linea;
  centro: Punto;
  ocupacion: number;           // estado.lineas[linea.id]?.abonados.length ?? 0
  pilotos: number;             // min(ocupacion, 4)
  lampara: EstadoLampara;
  enfocada?: boolean;
  alActivar: (lineaId: LineaId) => void;   // Enter/Space, click, dblclick
}
```

Adds: `onClick` (single pointer drop already handled by Tablero's SVG-level pointer handlers; `alActivar` here covers keyboard Enter/Space and double-click per Req 5.2 and 5.6), `role="button"`, `tabIndex={0}`, visible focus ring styled via `:focus-visible` using `--luz-ambar` / `--color-ambar` (Req 5.4), and the `aria-label` pluralization already implemented in the prototype (Req 5.5) — kept as-is since it matches "abonado"/"abonados".

### Lampara (unchanged interface, extended rendering)

Existing `EstadoLampara = "apagada" | "encendida" | "hablando"` is kept. The amber blink (Req 6.6) is a CSS animation (`@keyframes` in a module or inline `<style>`, since the project has no CSS module convention yet beyond `tokens.css`) gated by a `prefers-reduced-motion` media query that freezes the animation and keeps the lamp steady amber (Req 6.7, 10 implied).

### Cable (extended rendering)

```ts
interface CableProps {
  puntos: Punto[];
  color: string;
  reducido?: boolean; // prefers-reduced-motion: no sway — still respects fixed endpoints from Cuerda
}
```

The multi-layer stroke (Req 8.4) is implemented as five stacked `<path d={caminoSvg(puntos)}>` elements sharing one `d`, differing only in `stroke-width`/`stroke`/`stroke-dasharray`/`opacity`, plus two shadow passes (Req 8.5) drawn first (so they sit under the cable layers) with `filter: blur(...)` or a cheap approximation (`stroke-opacity` + offset duplicate path) to avoid adding an SVG filter dependency cost. Z-order in the SVG tree: shadows → cable layers → Clavija name plates, satisfying Req 8.7 ("Cable beneath the name plates") by rendering `<Cable>` before the `LINEAS.map(...)` block (opposite of the current prototype order, which must be swapped).

### EventosTablero defaults

```ts
const NOOP_EVENTOS: EventosTablero = {
  onEnchufar: () => {},
  onDesenchufar: () => {},
  onSonido: () => {},
};
```
Tablero merges `eventos` prop over `NOOP_EVENTOS` so any subset may be supplied (Req 7.7).

## Data Models

Adopting `lib/tipos.ts` as the single source of truth. Two code changes are required to align existing code with it:

1. **`config/lineas.ts`**: change `posicion: { fila, columna }` to top-level `fila`, `columna` fields on each `Linea`, matching `lib/tipos.ts`'s `Linea` interface. `centroClavija` in Tablero reads `linea.fila` / `linea.columna` directly.
2. **`lib/centralita.ts`**: change `EstadoTablero` handling from a flat `Record<LineaId, EstadoLinea>` to the nested `{ lineas: Record<LineaId, { abonados: Abonado[]; alguienHabla: boolean }> }` shape. `aplicarMensaje`'s cases are rewritten to read/write through `estado.lineas[...]`, and `EstadoLinea`'s `abonados: string[]` of identities is reconciled with `Linea.abonados: Abonado[]` (full objects) — `aplicarMensaje` now looks up or constructs an `Abonado` for the identity rather than storing a bare string, since `EstadoTablero.lineas[id].abonados` is typed as `Abonado[]`.

No new shared types are introduced; the Tablero consumes exactly `EstadoTablero`, `EventosTablero`, `Linea`, `LineaId`, `Punto`, `RADIO_ENCAJE_PX` from `lib/tipos.ts`.

Tablero-local (non-shared) types, defined in `components/Tablero.tsx` or `lib/cuerda.ts`:

```ts
interface ClavijaPosicion {
  id: LineaId;
  centro: Punto;
}

type ResultadoSuelta =
  | { tipo: "sin_cambio" }
  | { tipo: "enchufar"; linea: LineaId; centro: Punto }
  | { tipo: "desenchufar" }
  | { tipo: "rechazado"; motivo: "capacidad" };
```

### Deriving render state from EstadoTablero (Req 6.1-6.4)

```ts
function lamparaDeLinea(estado: EstadoLinea | undefined): EstadoLampara {
  if (!estado || estado.abonados.length === 0) return "apagada";
  return estado.alguienHabla ? "hablando" : "encendida";
}

function pilotosDeLinea(estado: EstadoLinea | undefined): number {
  return Math.min(estado?.abonados.length ?? 0, 4);
}
```

These are pure functions, colocated in `lib/cuerda.ts` (or a new tiny `lib/estado.ts` to avoid overloading cuerda.ts with non-rope logic — chosen: new `lib/estado.ts`, since `cuerda.ts`'s docstring states it is rope simulation only and `tech.md` requires pure logic to live in `lib/` regardless of file). This keeps them unit-testable without React.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

The prework above identified several groups of redundant or overlapping candidate properties. Reflection and consolidation:

- 2.4, 6.1, 6.2, 6.3 all describe the same `lamparaDeLinea` mapping; combined into Property 5.
- 3.3 is subsumed by Property 6 (Req 8.1, origin/end stay fixed every step).
- 3.5, 3.6 are subsumed by Properties 7-8 (Req 9.1-9.3, `clavijaCercana` correctness) since `manejarSuelta`'s snap decision delegates entirely to `clavijaCercana`.
- 5.2, 5.6, 7.1, 7.2 delegate to Properties 1-4 (Req 4 properties on `manejarSuelta`), since every input modality (pointer, keyboard, double-click) produces its effect by calling the same pure decision function.
- 9.1 and 9.3 are combined into Property 7, since "returns an id with minimal distance among all Clavijas" is strictly stronger than and implies "returns an id within radius when one exists."
- 9.4 and 9.5 are combined into Property 9, since both describe the structural shape of `caminoSvg`'s output.

### Property 1: At most one plugged Linea at a time

*For any* sequence of plug/drop operations applied to the Usuario's Cable, after each operation the Usuario's `abonado` identity appears in the `abonados` list of at most one Linea.

**Validates: Requirements 4.1**

### Property 2: Switching lines unplugs before plugging

*For any* state where the Cable is plugged into Linea A, and any drop onto a different Linea B that is not at capacity, `manejarSuelta` SHALL produce a result whose effects, when applied, call `onDesenchufar(A)` before `onEnchufar(B)`.

**Validates: Requirements 4.2**

### Property 3: Dropping on the current Linea is a no-op

*For any* Linea L that the Cable is currently plugged into, dropping the Extremo on L again SHALL yield `{ tipo: "sin_cambio" }` from `manejarSuelta`, triggering neither `onEnchufar` nor `onDesenchufar`.

**Validates: Requirements 4.3**

### Property 4: Dragging away unplugs and returns to the Repisa

*For any* state where the Cable is plugged into some Linea, dropping the Extremo at a point farther than `RADIO_ENCAJE_PX` from every Clavija SHALL yield `{ tipo: "desenchufar" }`, and the resulting Extremo position SHALL equal the Repisa position exactly.

**Validates: Requirements 3.6, 4.4**

### Property 5: Capacity rejection

*For any* Linea whose current occupancy (`abonados.length`) equals its `capacidad`, attempting to plug the Cable into it SHALL yield `{ tipo: "rechazado", motivo: "capacidad" }`, the Extremo SHALL return to its position before the attempt, and `onSonido("rebote")` SHALL be requested.

**Validates: Requirements 4.5**

### Property 6: Lamp state is a pure function of occupancy and speech

*For all* `EstadoLinea` values, `lamparaDeLinea` SHALL return `"apagada"` when `abonados` is empty, `"hablando"` when `abonados` is non-empty and `alguienHabla` is true, and `"encendida"` when `abonados` is non-empty and `alguienHabla` is false — independent of whether the Usuario's own Cable is plugged into that Linea or any other.

**Validates: Requirements 2.4, 6.1, 6.2, 6.3**

### Property 7: Piloto count tracks occupancy up to 4

*For all* `EstadoLinea` values, `pilotosDeLinea` SHALL return the lesser of the number of abonados and 4.

**Validates: Requirements 6.4**

### Property 8: Cuerda endpoints stay fixed

*For all* origin and end points, and *for any* number of simulation steps between 1 and 200, after each call to `pasoCuerda` the first point of the Cuerda SHALL equal the origin exactly and the last point SHALL equal the end exactly.

**Validates: Requirements 8.1**

> Rope model (updated while closing task 3.2): the Repisa counterweight takes up slack every step. `longitudReposo(origen, extremo, n)` is the current span plus 1% slack times cos² of the span angle, divided by n-1. Gravity per point scales with segment length (`tramoReferencia` 150 px), a tension pass pulls each point toward its neighbours' midpoint (`tension` 0.3), damping is 0.94 and the solver runs 12 iterations. Measured worst sag after 100 steps is about 6.4% of the span.

### Property 9: Cuerda settles with bounded sag

*For all* origin and end points with a non-zero distance between them, after 100 steps of `pasoCuerda` with both endpoints held fixed, the midpoint of the Cuerda SHALL lie on the side of the origin-end line that gravity pulls toward, and its perpendicular distance from that line SHALL be no greater than 10% of the origin-to-end distance.

**Validates: Requirements 8.2**

### Property 10: Segment length stays within the rest length

*For all* Cuerdas produced by `crearCuerda` and advanced by any number of `pasoCuerda` calls, the distance between every pair of consecutive points SHALL not exceed `longitudSegmento` by more than the solver's convergence tolerance.

**Validates: Requirements 8.3**

### Property 11: `clavijaCercana` returns the minimal-distance Clavija within radius

*For any* non-empty set of Clavijas with distinct positions and any Extremo point, if `clavijaCercana` returns a non-null id, the distance from that Clavija's center to the Extremo SHALL be less than or equal to `RADIO_ENCAJE_PX` and SHALL be less than or equal to the distance from every other Clavija's center to the Extremo.

**Validates: Requirements 9.1, 9.3**

### Property 12: `clavijaCercana` returns null when nothing is in range

*For any* set of Clavijas and any Extremo point, if the distance from every Clavija's center to the Extremo exceeds `RADIO_ENCAJE_PX`, `clavijaCercana` SHALL return null.

**Validates: Requirements 9.2**

### Property 13: `caminoSvg` structure matches point count

*For all* non-empty lists of points, the string returned by `caminoSvg` SHALL start with `"M"`, SHALL contain exactly `points.length - 1` occurrences of the `"L"` command, and `caminoSvg([])` SHALL equal the empty string.

**Validates: Requirements 9.4, 9.5**

### Property 14: `aria-label` names the Linea and pluralizes correctly

*For all* Linea names and all non-negative integer occupancy counts, the Clavija's `aria-label` SHALL contain the Linea name and the occupancy count, and SHALL contain the word `"abonado"` (not followed by `"s"`) when the count is exactly 1, and `"abonados"` for every other count.

**Validates: Requirements 5.5**

### Property 15: Coordinate conversion scales pointer position into Tablero space

*For all* pointer client coordinates, bounding rectangles with positive width and height, and target Tablero dimensions, `convertirCoordenadas` SHALL return a point whose x and y are the pointer's position within the rectangle scaled linearly to the Tablero's coordinate space, such that a pointer at the rectangle's top-left maps to `(0, 0)` and a pointer at the rectangle's bottom-right maps to `(ancho, alto)`.

**Validates: Requirements 3.2**

### Property 16: SVG title names the owner

*For all* non-empty `nombre` strings, the Tablero's `<title>` text SHALL equal `"Centralita de " + nombre`.

**Validates: Requirements 10.3**

### Property 17: Live region announces the current Linea

*For all* sequences of Linea changes (including a return to the unplugged state), the live region's text SHALL equal the `nombre` of the most recently plugged Linea, or the resting label when unplugged.

**Validates: Requirements 10.4**

## Error Handling

- **Capacity rejection (4.5)**: handled entirely inside the pure `manejarSuelta` as a typed result (`{ tipo: "rechazado", motivo: "capacidad" }`) rather than a thrown error, since it is an expected outcome of normal use, not an exceptional condition. Tablero reacts by snapping the Extremo back to its pre-drop position and requesting `onSonido("rebote")`; no error is surfaced to the console or thrown.
- **Malformed or partial `EstadoTablero`**: `lamparaDeLinea` and `pilotosDeLinea` treat a missing `EstadoLinea` for a known Linea id as empty (`abonados: []`, `alguienHabla: false`), so a Linea absent from `estado.lineas` renders as `apagada` with 0 pilots rather than throwing. This matches Requirement 7.7's spirit of degrading gracefully before the voz-y-presencia integration is wired up.
- **`aplicarMensaje` with unknown message `linea`**: for `"hablando"` messages referencing a Linea not present in `estado.lineas`, the existing guard (`if (!l) return estado`) is kept — the message is ignored rather than throwing, since a stale or out-of-order message should not crash the board.
- **Pointer cancellation (3.7)**: `onPointerCancel` and `onPointerLeave` on the SVG root are wired to the same `soltar()` path as `onPointerUp`, so a cancelled or departed pointer always resolves the drag deterministically using the last known `objetivoRef` position, rather than leaving `arrastrando` stuck `true`.
- **Keyboard operation on an unfocusable or disabled Clavija**: not a reachable state in this design (every rendered Clavija is always focusable and always activatable), so no error path is defined for it.
- **Reduced motion / missing CSS custom properties**: if `prefers-reduced-motion` cannot be read (e.g., in a test DOM without `matchMedia`), the Cable and Lampara default to the animated (non-reduced) branch; this is a presentational fallback, not a thrown error.

## Testing Strategy

**Unit tests (Vitest)** — focus on specific examples, edge cases and integration points, not exhaustive input coverage:
- `crearCuerda`, `pasoCuerda`: fixed-endpoint example (already in `lib/cuerda.test.ts`), plus the new property tests below.
- `clavijaCercana`, `caminoSvg`: existing examples in `lib/cuerda.test.ts` are kept for documentation value alongside the new properties.
- `manejarSuelta`: example tests for the "no-op on same clavija" and "capacity rejection with a specific full Linea" scenarios, as concrete illustrations alongside Properties 3 and 5.
- `lamparaDeLinea` / `pilotosDeLinea`: a handful of boundary examples (0, 1, 4, 5 abonados) in addition to Properties 6 and 7.
- Keyboard wiring: Enter/Space and Escape produce the same state transition as the corresponding pointer action (Req 5.2, 5.3, 5.6) — example-based, since this is integration between input handlers and the already property-tested `manejarSuelta`.
- Event wiring: `onEnchufar`/`onDesenchufar` called exactly once per transition with the right `LineaId`, `onSonido("enchufar"/"desenchufar")` fired on the matching transition, and no-op defaults used when `eventos` is omitted (Req 7.1-7.4, 7.7) — example-based, each a single assertion per scenario.
- `aplicarMensaje` in `lib/centralita.ts`: example tests for each `MensajeCentralita` variant against the `{ lineas: ... }` shape, including the unknown-linea guard.

**Property tests (fast-check, already idiomatic for a Vitest + TypeScript stack)** — minimum 100 iterations each, one test per property above:

- Property 1 (uniqueness): generate random sequences of plug/drop actions over a small fixed set of Linea ids and capacities; after each step, assert the invariant.
- Property 2 (order): generate two distinct Linea ids and a starting plugged state; assert the call order recorded by spy callbacks.
- Property 3 (no-op): generate a random Linea id and assert dropping on itself is a no-op.
- Property 4 (drag-away): generate random Clavija layouts and a drop point guaranteed to be outside every radius; assert the result and Extremo position.
- Property 5 (capacity): generate random `capacidad` and occupancy at that capacity; assert rejection.
- Property 6 (lamp mapping): generate random `EstadoLinea` values (array of abonado ids of random length, random boolean); assert the returned `EstadoLampara`.
- Property 7 (pilotos): generate random-length abonado arrays; assert `min(n, 4)`.
- Property 8 (fixed endpoints): generate random origin/end point pairs and a random step count 1-200; assert endpoint equality after each run.
- Property 9 (sag bound): generate random origin/end pairs with non-zero distance; run 100 steps; assert the sag bound.
- Property 10 (segment length): generate random origin/end pairs and random point counts; run a random number of steps; assert no segment exceeds `longitudSegmento` beyond tolerance.
- Property 11 (nearest within radius): generate random sets of Clavija positions and a random Extremo; assert minimality and radius when non-null.
- Property 12 (null when out of range): generate random Clavija sets and an Extremo constructed to be outside every radius; assert null.
- Property 13 (path structure): generate random-length point arrays; assert the `M`/`L` counts and the empty-list case.
- Property 14 (aria-label): generate random Linea names (including unicode/punctuation) and random non-negative counts; assert label content and pluralization.
- Property 15 (coordinate scaling): generate random client coordinates, rectangles, and Tablero dimensions; assert the corner-mapping and linear-scaling properties.
- Property 16 (title): generate random non-empty strings; assert the title format.
- Property 17 (live region): generate random sequences of Linea names and unplug events; assert the announced text tracks the latest event.

Each property test is tagged with a comment referencing its design property, e.g.:
```ts
// Feature: tablero-cable, Property 11: clavijaCercana returns the minimal-distance Clavija within radius
```

**Integration/E2E (Playwright)**, per Requirement 9.7: a single drag-from-Repisa-to-Clavija scenario verifying `onEnchufar` fires with the expected Linea id — one concrete example, not a property, since it exercises real pointer events and DOM layout rather than pure logic.

**Not covered by automated tests** (per the requirements' own scope and the PBT-applicability assessment above): visual/textural fidelity (8.4-8.6), exact grid layout and SVG scaling (1.2, 1.4), WCAG contrast of the fixed token palette (10.2), and the 100ms re-render timing guarantee (6.5) — these are either purely visual, tied to a fixed and small set of fixed inputs better suited to manual/snapshot review, or depend on React's rendering guarantees rather than our logic.
