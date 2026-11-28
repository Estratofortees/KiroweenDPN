import { describe, expect, it } from "vitest";
import { clavijaCercana, crearCuerda, pasoCuerda } from "./cuerda";

describe("clavijaCercana", () => {
  const clavijas = [
    { id: "L01", centro: { x: 100, y: 100 } },
    { id: "L02", centro: { x: 300, y: 100 } },
  ];
  it("encaja a menos de 40 px", () => {
    expect(clavijaCercana({ x: 130, y: 100 }, clavijas)).toBe("L01");
  });
  it("no encaja a más de 40 px", () => {
    expect(clavijaCercana({ x: 200, y: 100 }, clavijas)).toBeNull();
  });
});

describe("pasoCuerda", () => {
  it("mantiene fijos los extremos", () => {
    const o = { x: 0, y: 0 };
    const e = { x: 100, y: 0 };
    const c = crearCuerda(o, e);
    for (let i = 0; i < 30; i++) pasoCuerda(c, o, e);
    expect(c.puntos[0]).toEqual(o);
    expect(c.puntos[c.puntos.length - 1]).toEqual(e);
  });
  it("cuelga por gravedad", () => {
    const o = { x: 0, y: 0 };
    const e = { x: 100, y: 0 };
    const c = crearCuerda(o, e);
    for (let i = 0; i < 100; i++) pasoCuerda(c, o, e);
    expect(c.puntos[Math.floor(c.puntos.length / 2)].y).toBeGreaterThan(0);
  });
});
