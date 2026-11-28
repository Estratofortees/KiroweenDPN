import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { crearCuerda, pasoCuerda } from "./cuerda";

// Points within (and somewhat beyond) the 1280x720 Tablero space.
const punto = fc.record({
  x: fc.double({ min: -2000, max: 2000, noNaN: true, noDefaultInfinity: true }),
  y: fc.double({ min: -2000, max: 2000, noNaN: true, noDefaultInfinity: true }),
});

describe("cuerda properties", () => {
  // Feature: tablero-cable, Property 8: Cuerda endpoints stay fixed
  // **Validates: Requirements 8.1**
  it("Property 8: endpoints equal origin and end exactly after every step", () => {
    fc.assert(
      fc.property(
        punto,
        punto,
        fc.integer({ min: 1, max: 200 }),
        fc.integer({ min: 2, max: 30 }),
        (origen, extremo, pasos, numPuntos) => {
          const cuerda = crearCuerda(origen, extremo, numPuntos);
          const ultimo = cuerda.puntos.length - 1;
          for (let i = 0; i < pasos; i++) {
            pasoCuerda(cuerda, origen, extremo);
            expect(cuerda.puntos[0]).toEqual(origen);
            expect(cuerda.puntos[ultimo]).toEqual(extremo);
          }
        },
      ),
      { numRuns: 100 },
    );
  });

  // Feature: tablero-cable, Property 9: Cuerda settles with bounded sag
  // **Validates: Requirements 8.2**
  it("Property 9: after 100 steps the midpoint sags toward gravity by at most 10% of the span", () => {
    fc.assert(
      fc.property(
        punto,
        punto,
        fc.integer({ min: 2, max: 30 }),
        (origen, extremo, numPuntos) => {
          // Realistic spans only: 50 px to ~2000 px between origin and end.
          const distancia = Math.hypot(extremo.x - origen.x, extremo.y - origen.y);
          fc.pre(distancia >= 50 && distancia <= 2000);

          const cuerda = crearCuerda(origen, extremo, numPuntos);
          for (let i = 0; i < 100; i++) pasoCuerda(cuerda, origen, extremo);

          // Midpoint of the rope (average of the two middle points when the count is even).
          const n = cuerda.puntos.length;
          const a = cuerda.puntos[Math.floor((n - 1) / 2)];
          const b = cuerda.puntos[Math.ceil((n - 1) / 2)];
          const medio = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };

          // Unit normal to the origin-end line, oriented toward gravity (+y in SVG space).
          const ux = (extremo.x - origen.x) / distancia;
          const uy = (extremo.y - origen.y) / distancia;
          let nx = -uy;
          let ny = ux;
          if (ny < 0) {
            nx = -nx;
            ny = -ny;
          }
          const desplazamiento =
            (medio.x - origen.x) * nx + (medio.y - origen.y) * ny;

          const tolerancia = 1e-6 * Math.max(1, distancia);
          expect(desplazamiento).toBeGreaterThanOrEqual(-tolerancia);
          expect(desplazamiento).toBeLessThanOrEqual(0.1 * distancia + tolerancia);
        },
      ),
      { numRuns: 100 },
    );
  });
});