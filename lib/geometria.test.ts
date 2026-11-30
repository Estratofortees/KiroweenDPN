import { describe, expect, it } from "vitest";
import { ALTO_TABLERO, ANCHO_TABLERO, centroClavija } from "./cuerda";
import { ESCENA, centroPuesto } from "../components/visual/geometriaPuesto";
import { LINEAS } from "../config/lineas";

// La lógica (encaje del cable) y el dibujo deben usar los mismos centros de clavija.
describe("geometría del Tablero", () => {
  it("el lienzo coincide con la Escena", () => {
    expect({ ancho: ANCHO_TABLERO, alto: ALTO_TABLERO }).toEqual({ ancho: ESCENA.ancho, alto: ESCENA.alto });
  });
  it("centroClavija coincide con centroPuesto en todas las líneas", () => {
    for (const l of LINEAS) expect(centroClavija(l)).toEqual(centroPuesto(l.fila, l.columna));
  });
  it("las clavijas están a más de dos radios de encaje entre sí", () => {
    const c = LINEAS.map(centroClavija);
    for (let i = 0; i < c.length; i++)
      for (let j = i + 1; j < c.length; j++) expect(Math.hypot(c[i].x - c[j].x, c[i].y - c[j].y)).toBeGreaterThan(80);
  });
});
