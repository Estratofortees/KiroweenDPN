import { describe, expect, it } from "vitest";
import { alActividad, alCambiarOtros, crearVigilancia, INACTIVO_MAX_MS, motivoCorte, SOLO_MAX_MS } from "./inactividad";

describe("auto-desconexión", () => {
  it("solo en la party: corta al llegar al límite, no antes", () => {
    const v = crearVigilancia(0, 0);
    expect(motivoCorte(v, SOLO_MAX_MS - 1)).toBeNull();
    expect(motivoCorte(v, SOLO_MAX_MS)).toBe("solo");
  });

  it("si entra alguien se reinicia la cuenta de solo", () => {
    let v = crearVigilancia(0, 0);
    v = alCambiarOtros(v, 1, 60_000);
    expect(motivoCorte(v, SOLO_MAX_MS + 1)).toBeNull();
    v = alCambiarOtros(v, 0, 120_000);
    expect(motivoCorte(v, 120_000 + SOLO_MAX_MS - 1)).toBeNull();
    expect(motivoCorte(v, 120_000 + SOLO_MAX_MS)).toBe("solo");
  });

  it("acompañado pero sin actividad: corta por inactividad; la actividad lo aplaza", () => {
    let v = crearVigilancia(0, 2);
    expect(motivoCorte(v, INACTIVO_MAX_MS - 1)).toBeNull();
    v = alActividad(v, INACTIVO_MAX_MS - 1);
    expect(motivoCorte(v, INACTIVO_MAX_MS)).toBeNull();
    expect(motivoCorte(v, 2 * INACTIVO_MAX_MS - 1)).toBe("inactivo");
  });

  it("alCambiarOtros no cambia nada si el número no cruza el cero", () => {
    const v = crearVigilancia(5, 0);
    expect(alCambiarOtros(v, 0, 99)).toBe(v);
    const w = crearVigilancia(5, 1);
    expect(alCambiarOtros(w, 3, 99)).toBe(w);
  });
});
