import { describe, expect, it } from "vitest";
import { ALTO_TABLERO, ANCHO_TABLERO, punteroAEscenario } from "./cuerda";

/** SVG simulado: solo hace falta getBoundingClientRect. */
function svgCon(left: number, top: number, width: number, height: number): SVGSVGElement {
  return { getBoundingClientRect: () => ({ left, top, width, height }) } as unknown as SVGSVGElement;
}

/** Inversa de punteroAEscenario para el mismo rectángulo: dónde cae en pantalla un punto del escenario. */
function aPantalla(p: { x: number; y: number }, left: number, top: number, width: number, height: number) {
  const k = Math.min(width / ANCHO_TABLERO, height / ALTO_TABLERO);
  return {
    clientX: left + (width - ANCHO_TABLERO * k) / 2 + p.x * k,
    clientY: top + (height - ALTO_TABLERO * k) / 2 + p.y * k,
  };
}

const CLAVIJA_01 = { x: 295, y: 291 };

describe("punteroAEscenario", () => {
  const casos: [string, number, number, number, number][] = [
    ["1280×800, escala 1", 0, 0, 1280, 800],
    ["1920×1080, franjas a los lados", 0, 0, 1920, 1080],
    ["1000×1000, franjas arriba y abajo", 0, 0, 1000, 1000],
    ["desplazado en la página", 37, 12, 1440, 900],
  ];
  for (const [nombre, l, t, w, h] of casos) {
    it(`${nombre}: el centro de la clavija 01 sale en (295, 291)`, () => {
      const p = punteroAEscenario(aPantalla(CLAVIJA_01, l, t, w, h), svgCon(l, t, w, h));
      expect(Math.abs(p.x - CLAVIJA_01.x)).toBeLessThanOrEqual(0.5);
      expect(Math.abs(p.y - CLAVIJA_01.y)).toBeLessThanOrEqual(0.5);
    });
  }

  it("1280×800: el píxel de pantalla es el del escenario", () => {
    expect(punteroAEscenario({ clientX: 295, clientY: 291 }, svgCon(0, 0, 1280, 800))).toEqual({ x: 295, y: 291 });
  });

  it("1920×1080: descuenta la franja lateral de 96 px y escala 1.35", () => {
    // k = min(1.5, 1.35) = 1.35; ancho útil 1728, franja (1920 − 1728) / 2 = 96
    const p = punteroAEscenario({ clientX: 96 + 295 * 1.35, clientY: 291 * 1.35 }, svgCon(0, 0, 1920, 1080));
    expect(p.x).toBeCloseTo(295, 5);
    expect(p.y).toBeCloseTo(291, 5);
  });

  it("1000×1000: descuenta la franja superior de 187.5 px y escala 0.78125", () => {
    // k = min(0.78125, 1.25) = 0.78125; alto útil 625, franja (1000 − 625) / 2 = 187.5
    const p = punteroAEscenario({ clientX: 295 * 0.78125, clientY: 187.5 + 291 * 0.78125 }, svgCon(0, 0, 1000, 1000));
    expect(p.x).toBeCloseTo(295, 5);
    expect(p.y).toBeCloseTo(291, 5);
  });
});
