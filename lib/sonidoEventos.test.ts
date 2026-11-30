import { describe, expect, it } from "vitest";
import { sonidosPorCambio } from "./sonidoEventos";
import type { Abonado, EstadoTablero } from "./tipos";

const ab = (identity: string): Abonado => ({
  identity,
  nombre: identity,
  colorCable: "#7a2230",
  lineaActual: null,
  hablando: false,
  silenciado: false,
});

function estado(lineas: Record<string, string[]>): EstadoTablero {
  const r: EstadoTablero["lineas"] = {};
  for (const [id, ids] of Object.entries(lineas)) r[id] = { abonados: ids.map(ab), alguienHabla: false };
  return { lineas: r };
}

describe("sonidosPorCambio", () => {
  it("sin estado anterior no suena nada", () => {
    expect(sonidosPorCambio(null, estado({ L01: ["yo"] }), "yo")).toEqual([]);
  });
  it("conexión al entrar yo en una línea", () => {
    expect(sonidosPorCambio(estado({ L01: [] }), estado({ L01: ["yo"] }), "yo")).toEqual(["conexion"]);
  });
  it("conexión al cambiar de línea", () => {
    expect(sonidosPorCambio(estado({ L01: ["yo"], L02: [] }), estado({ L01: [], L02: ["yo"] }), "yo")).toEqual(["conexion"]);
  });
  it("sin timbre por quienes ya estaban al entrar yo", () => {
    const s = sonidosPorCambio(estado({ L01: ["a", "b"] }), estado({ L01: ["a", "b", "yo"] }), "yo");
    expect(s).toEqual(["conexion"]);
  });
  it("timbre cuando entra otro en mi línea", () => {
    expect(sonidosPorCambio(estado({ L01: ["yo"] }), estado({ L01: ["yo", "a"] }), "yo")).toEqual(["timbre"]);
  });
  it("sin timbre cuando entra otro en otra línea", () => {
    expect(sonidosPorCambio(estado({ L01: ["yo"], L02: [] }), estado({ L01: ["yo"], L02: ["a"] }), "yo")).toEqual([]);
  });
  it("sin sonido si nadie entra, si alguien sale o si no estoy en ninguna línea", () => {
    expect(sonidosPorCambio(estado({ L01: ["yo", "a"] }), estado({ L01: ["yo"] }), "yo")).toEqual([]);
    expect(sonidosPorCambio(estado({ L01: ["yo"] }), estado({ L01: ["yo"] }), "yo")).toEqual([]);
    expect(sonidosPorCambio(estado({ L01: ["yo"] }), estado({ L01: [] }), "yo")).toEqual([]);
    expect(sonidosPorCambio(estado({ L01: [] }), estado({ L01: ["a"] }), "yo")).toEqual([]);
  });
});
