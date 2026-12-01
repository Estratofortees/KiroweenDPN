import { describe, expect, it } from "vitest";
import { ENCHUFE_INICIAL, reducirEnchufe, type AccionEnchufe, type EstadoEnchufe } from "./resultadoEnchufe";
import type { MotivoEnchufe } from "./tipos";

/** Aplica varias acciones y devuelve el estado final y todos los efectos. */
function aplicar(acciones: AccionEnchufe[], inicial: EstadoEnchufe = ENCHUFE_INICIAL) {
  let s = inicial;
  const efectos = [];
  for (const a of acciones) {
    const r = reducirEnchufe(s, a);
    s = r.estado;
    efectos.push(r.efecto);
  }
  return { s, efectos: efectos.filter((e) => e.tipo !== "ninguno") };
}

describe("reducirEnchufe", () => {
  it("ok: true deja el cable en la línea y confirmada, sin efecto", () => {
    const { s, efectos } = aplicar([
      { tipo: "enchufar", linea: "L01" },
      { tipo: "resultado", intento: 1, linea: "L01", resultado: { ok: true } },
    ]);
    expect(s.linea).toBe("L01");
    expect(s.fase).toBe("confirmada");
    expect(efectos).toEqual([]);
  });

  it.each<MotivoEnchufe>(["llena", "microfono", "conexion"])("ok: false (%s) devuelve el cable y da comunica", (motivo) => {
    const { s, efectos } = aplicar([
      { tipo: "enchufar", linea: "L03" },
      { tipo: "resultado", intento: 1, linea: "L03", resultado: { ok: false, motivo } },
    ]);
    expect(s.linea).toBeNull();
    expect(s.fase).toBe("libre");
    expect(efectos).toEqual([{ tipo: "comunica", linea: "L03", motivo }]);
  });

  it("mientras está pendiente, los estados nuevos no sueltan el cable", () => {
    const { s, efectos } = aplicar([
      { tipo: "enchufar", linea: "L02" },
      { tipo: "estado", lineaEnEstado: null },
      { tipo: "estado", lineaEnEstado: "L05" },
      { tipo: "estado", lineaEnEstado: null },
    ]);
    expect(s.linea).toBe("L02");
    expect(s.fase).toBe("pendiente");
    expect(efectos).toEqual([]);
  });

  it("un resultado viejo tras desenchufar no cambia nada", () => {
    const { s, efectos } = aplicar([
      { tipo: "enchufar", linea: "L01" },
      { tipo: "desenchufar" },
      { tipo: "resultado", intento: 1, linea: "L01", resultado: { ok: true } },
    ]);
    expect(s.linea).toBeNull();
    expect(s.fase).toBe("libre");
    expect(efectos).toEqual([]);
  });

  it("un fallo viejo tras cambiar de línea deja pendiente la nueva", () => {
    const { s, efectos } = aplicar([
      { tipo: "enchufar", linea: "L01" },
      { tipo: "enchufar", linea: "L02" },
      { tipo: "resultado", intento: 1, linea: "L01", resultado: { ok: false, motivo: "llena" } },
    ]);
    expect(s.linea).toBe("L02");
    expect(s.fase).toBe("pendiente");
    expect(efectos).toEqual([]);
  });

  it("un corte posterior da comunica una sola vez", () => {
    const { s, efectos } = aplicar([
      { tipo: "enchufar", linea: "L04" },
      { tipo: "resultado", intento: 1, linea: "L04", resultado: { ok: true } },
      { tipo: "estado", lineaEnEstado: "L04" },
      { tipo: "estado", lineaEnEstado: null },
      { tipo: "estado", lineaEnEstado: null },
    ]);
    expect(s.linea).toBeNull();
    expect(efectos).toEqual([{ tipo: "comunica", linea: "L04", motivo: "conexion" }]);
  });

  it("sin haberse visto en la línea, un estado sin mí no es un corte", () => {
    const { s, efectos } = aplicar([
      { tipo: "enchufar", linea: "L04" },
      { tipo: "resultado", intento: 1, linea: "L04", resultado: { ok: true } },
      { tipo: "estado", lineaEnEstado: null },
    ]);
    expect(s.linea).toBe("L04");
    expect(efectos).toEqual([]);
  });

  it("al arrancar sin gestos adopta la línea que trae el estado", () => {
    const { s } = aplicar([{ tipo: "estado", lineaEnEstado: "L06" }]);
    expect(s).toMatchObject({ linea: "L06", fase: "confirmada", vista: true });
  });
});
