import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { caminoSvg, clavijaCercana, crearCuerda, pasoCuerda } from "./cuerda";
import { RADIO_ENCAJE_PX } from "./tipos";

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

  // Feature: tablero-cable, Property 10: Segment length stays within the rest length
  // **Validates: Requirements 8.3**
  it("Property 10: no segment exceeds longitudSegmento beyond the solver tolerance", () => {
    fc.assert(
      fc.property(
        punto,
        punto,
        fc.integer({ min: 1, max: 200 }),
        fc.integer({ min: 2, max: 30 }),
        (origen, extremo, pasos, numPuntos) => {
          const distancia = Math.hypot(extremo.x - origen.x, extremo.y - origen.y);
          fc.pre(distancia >= 1);
          const cuerda = crearCuerda(origen, extremo, numPuntos);
          for (let i = 0; i < pasos; i++) pasoCuerda(cuerda, origen, extremo);
          const tope = cuerda.longitudSegmento * 1.02 + 1e-6 * Math.max(1, distancia);
          for (let i = 0; i < cuerda.puntos.length - 1; i++) {
            const a = cuerda.puntos[i];
            const b = cuerda.puntos[i + 1];
            expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeLessThanOrEqual(tope);
          }
        },
      ),
      { numRuns: 100 },
    );
  });

  const clavijas = fc.uniqueArray(
    fc.record({ id: fc.string({ minLength: 1, maxLength: 4 }), centro: punto }),
    { minLength: 1, maxLength: 8, selector: (c) => c.id },
  );

  // Feature: tablero-cable, Property 11: clavijaCercana returns the minimal-distance Clavija within radius
  // **Validates: Requirements 9.1, 9.3**
  it("Property 11: clavijaCercana returns the nearest Clavija within the radius", () => {
    fc.assert(
      fc.property(clavijas, fc.nat({ max: 7 }), fc.double({ min: 0, max: RADIO_ENCAJE_PX, noNaN: true }), fc.double({ min: 0, max: 2 * Math.PI, noNaN: true }), (lista, k, r, ang) => {
        // Extremo colocado dentro del radio de una de las clavijas.
        const base = lista[k % lista.length].centro;
        const extremo = { x: base.x + r * Math.cos(ang), y: base.y + r * Math.sin(ang) };
        const id = clavijaCercana(extremo, lista);
        const dist = (c: { centro: { x: number; y: number } }) => Math.hypot(c.centro.x - extremo.x, c.centro.y - extremo.y);
        const minima = Math.min(...lista.map(dist));
        if (minima > RADIO_ENCAJE_PX) {
          expect(id).toBeNull();
          return;
        }
        expect(id).not.toBeNull();
        const elegida = lista.find((c) => c.id === id)!;
        expect(dist(elegida)).toBeLessThanOrEqual(RADIO_ENCAJE_PX);
        expect(dist(elegida)).toBe(minima);
      }),
      { numRuns: 100 },
    );
  });

  // Feature: tablero-cable, Property 12: clavijaCercana returns null when nothing is in range
  // **Validates: Requirements 9.2**
  it("Property 12: clavijaCercana returns null when every Clavija is out of range", () => {
    fc.assert(
      fc.property(clavijas, punto, (lista, extremo) => {
        const fuera = lista.filter(
          (c) => Math.hypot(c.centro.x - extremo.x, c.centro.y - extremo.y) > RADIO_ENCAJE_PX,
        );
        fc.pre(fuera.length > 0);
        expect(clavijaCercana(extremo, fuera)).toBeNull();
      }),
      { numRuns: 100 },
    );
  });

  // Feature: tablero-cable, Property 13: caminoSvg structure matches point count
  // **Validates: Requirements 9.4, 9.5**
  it("Property 13: caminoSvg has one M and one L per extra point, and is empty for no points", () => {
    fc.assert(
      fc.property(fc.array(punto, { maxLength: 40 }), (puntos) => {
        const d = caminoSvg(puntos);
        if (puntos.length === 0) {
          expect(d).toBe("");
          return;
        }
        expect(d.startsWith("M ")).toBe(true);
        expect((d.match(/M /g) ?? []).length).toBe(1);
        expect((d.match(/L /g) ?? []).length).toBe(puntos.length - 1);
      }),
      { numRuns: 100 },
    );
  });
});
