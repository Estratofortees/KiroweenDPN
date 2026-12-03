import { describe, expect, it } from "vitest";
import { CLAVE_YA_ENCHUFO, marcarYaEnchufo, yaEnchufoAlgunaVez, type Almacen } from "./primerEnchufe";

function almacenEnMemoria(): Almacen & { datos: Map<string, string> } {
  const datos = new Map<string, string>();
  return { datos, getItem: (k) => datos.get(k) ?? null, setItem: (k, v) => void datos.set(k, v) };
}

describe("flag yaEnchufoAlgunaVez", () => {
  it("empieza a false en una sesión nueva", () => {
    expect(yaEnchufoAlgunaVez(almacenEnMemoria())).toBe(false);
  });
  it("pasa a true tras el primer enchufe y se queda", () => {
    const a = almacenEnMemoria();
    marcarYaEnchufo(a);
    expect(a.datos.get(CLAVE_YA_ENCHUFO)).toBe("true");
    expect(yaEnchufoAlgunaVez(a)).toBe(true);
    marcarYaEnchufo(a);
    expect(yaEnchufoAlgunaVez(a)).toBe(true);
  });
  it("solo vale el valor exacto «true»", () => {
    const a = almacenEnMemoria();
    a.setItem(CLAVE_YA_ENCHUFO, "false");
    expect(yaEnchufoAlgunaVez(a)).toBe(false);
  });
  it("sin almacén o con un almacén que falla, no rompe", () => {
    const roto: Almacen = {
      getItem: () => {
        throw new Error("denegado");
      },
      setItem: () => {
        throw new Error("denegado");
      },
    };
    expect(yaEnchufoAlgunaVez(null)).toBe(false);
    expect(yaEnchufoAlgunaVez(roto)).toBe(false);
    expect(() => marcarYaEnchufo(null)).not.toThrow();
    expect(() => marcarYaEnchufo(roto)).not.toThrow();
  });
});
