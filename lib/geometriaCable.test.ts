import { describe, expect, it } from "vitest";
import { desplazamientoSombra, holgura } from "./geometriaCable";
import type { Punto } from "./tipos";

const colgante: Punto[] = [
  { x: 0, y: 0 },
  { x: 25, y: 20 },
  { x: 50, y: 40 },
  { x: 75, y: 20 },
  { x: 100, y: 0 },
];

describe("holgura", () => {
  it("es 0 en los extremos", () => {
    const h = holgura(colgante);
    expect(h[0]).toBe(0);
    expect(h[h.length - 1]).toBe(0);
  });
  it("es máxima en el punto más bajo", () => {
    const h = holgura(colgante);
    expect(h[2]).toBe(40);
    expect(Math.max(...h)).toBe(h[2]);
  });
  it("mide la distancia perpendicular con extremos a distinta altura", () => {
    const h = holgura([
      { x: 0, y: 0 },
      { x: 50, y: 100 },
      { x: 100, y: 0 },
    ]);
    expect(h[1]).toBeCloseTo(100, 5);
    const inclinada = holgura([
      { x: 0, y: 0 },
      { x: 0, y: 50 },
      { x: 100, y: 100 },
    ]);
    // distancia de (0,50) a la recta y = x: 50 / √2
    expect(inclinada[1]).toBeCloseTo(50 / Math.SQRT2, 5);
  });
  it("cuenta 0 por encima de la recta", () => {
    expect(holgura([{ x: 0, y: 0 }, { x: 50, y: -30 }, { x: 100, y: 0 }])[1]).toBe(0);
  });
  it("no falla con listas vacías, de un punto o con extremos iguales", () => {
    expect(holgura([])).toEqual([]);
    expect(holgura([{ x: 3, y: 4 }])).toEqual([0]);
    expect(holgura([{ x: 1, y: 1 }, { x: 1, y: 9 }, { x: 1, y: 1 }])).toEqual([0, 8, 0]);
  });
});

describe("desplazamientoSombra", () => {
  it("vale 0 en los extremos y es máximo (acotado) en el punto más bajo", () => {
    const d = desplazamientoSombra(colgante, 12);
    expect(d[0]).toEqual({ x: 0, y: 0 });
    expect(d[4]).toEqual({ x: 0, y: 0 });
    expect(d[2].y).toBe(12);
    expect(Math.max(...d.map((p) => p.y))).toBe(d[2].y);
  });
  it("va hacia abajo y a la derecha y nunca supera el máximo", () => {
    for (const p of desplazamientoSombra(colgante, 12)) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeLessThanOrEqual(12);
    }
  });
  it("separa poco un cable casi tenso", () => {
    const tenso = desplazamientoSombra(
      [{ x: 0, y: 0 }, { x: 50, y: 2 }, { x: 100, y: 0 }],
      12,
    );
    expect(tenso[1].y).toBeCloseTo(2, 5);
  });
  it("no falla con listas vacías o de un punto", () => {
    expect(desplazamientoSombra([], 10)).toEqual([]);
    expect(desplazamientoSombra([{ x: 0, y: 0 }], 10)).toEqual([{ x: 0, y: 0 }]);
  });
});
