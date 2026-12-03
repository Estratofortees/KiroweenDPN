import { describe, expect, it } from "vitest";
import {
  CLAVE_NUMERO,
  elegirNumero,
  filasFicha,
  formatearNumero,
  guardarNumero,
  leerNumeroGuardado,
  limpiarNumeros,
  numeroDeAtributos,
  resolverNumero,
  topeRango,
  type MapaNumeros,
} from "./numeroAbonado";
import type { Almacen } from "./primerEnchufe";

/** Azar fijo que recorre una lista de valores en [0, 1). */
function secuencia(...valores: number[]): () => number {
  let i = 0;
  return () => valores[i++ % valores.length];
}

describe("topeRango", () => {
  it("empieza en 1-10 y sube 10 cada vez que quedan 4 libres", () => {
    expect(topeRango(0)).toBe(10);
    expect(topeRango(5)).toBe(10);
    expect(topeRango(6)).toBe(20);
    expect(topeRango(15)).toBe(20);
    expect(topeRango(16)).toBe(30);
    expect(topeRango(26)).toBe(40);
  });
});

describe("elegirNumero", () => {
  it("elige dentro del rango que toca a los conectados", () => {
    for (let k = 0; k < 50; k++) {
      expect(elegirNumero([])).toBeGreaterThanOrEqual(1);
      expect(elegirNumero([])).toBeLessThanOrEqual(10);
    }
    expect(elegirNumero([], 0, () => 0.999)).toBe(10);
    // Con 6 conectados se abre 11-20.
    const seis = [1, 2, 3, 4, 5, 6];
    expect(elegirNumero(seis, undefined, () => 0.999)).toBe(20);
  });

  it("nunca repite uno ocupado", () => {
    const ocupados = [1, 2, 3, 5, 8];
    for (let k = 0; k < 200; k++) {
      const n = elegirNumero(ocupados, undefined, Math.random);
      expect(ocupados).not.toContain(n);
      expect(n).toBeLessThanOrEqual(10);
    }
    // Todos los libres son posibles y solo ellos.
    const libres = new Set<number>();
    for (let i = 0; i < 5; i++) libres.add(elegirNumero(ocupados, undefined, () => i / 5));
    expect([...libres].sort((a, b) => a - b)).toEqual([4, 6, 7, 9, 10]);
  });

  it("si el rango está lleno por números raros, sube el tope", () => {
    expect(elegirNumero([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 3, () => 0)).toBe(11);
  });
});

describe("resolverNumero (colisiones)", () => {
  const yo = { identity: "ab-yo", numero: 4, desde: 2000 };

  it("sin coincidencias se queda con su número", () => {
    const otros: MapaNumeros = { "ab-a": { numero: 3, desde: 1000 }, "ab-b": { numero: 7, desde: 3000 } };
    expect(resolverNumero(yo, otros)).toEqual({ numero: 4, desde: 2000 });
  });

  it("el que entró más tarde elige otro libre", () => {
    const otros: MapaNumeros = { "ab-a": { numero: 4, desde: 1000 }, "ab-b": { numero: 7, desde: 500 } };
    for (let k = 0; k < 50; k++) {
      const r = resolverNumero(yo, otros, Math.random);
      expect([4, 7]).not.toContain(r.numero);
      expect(r.desde).toBe(2000);
    }
  });

  it("el que entró antes conserva el suyo", () => {
    const otros: MapaNumeros = { "ab-tarde": { numero: 4, desde: 9000 } };
    expect(resolverNumero(yo, otros).numero).toBe(4);
  });

  it("si entraron a la vez, decide la identity y solo uno cambia", () => {
    const a = { identity: "ab-a", numero: 5, desde: 1000 };
    const b = { identity: "ab-b", numero: 5, desde: 1000 };
    const azar = secuencia(0.5);
    const ra = resolverNumero(a, { [b.identity]: b }, azar);
    const rb = resolverNumero(b, { [a.identity]: a }, azar);
    expect(ra.numero).toBe(5);
    expect(rb.numero).not.toBe(5);
  });

  it("ignora su propia entrada en el mapa", () => {
    expect(resolverNumero(yo, { [yo.identity]: { numero: 4, desde: 0 } }).numero).toBe(4);
  });
});

describe("formato, atributos y sesión", () => {
  it("dos cifras", () => {
    expect(formatearNumero(3)).toBe("03");
    expect(formatearNumero(17)).toBe("17");
    expect(formatearNumero(120)).toBe("120");
  });

  it("lee los atributos de LiveKit y rechaza los que no valen", () => {
    expect(numeroDeAtributos({ numero: "7", numeroDesde: "123" })).toEqual({ numero: 7, desde: 123 });
    expect(numeroDeAtributos({ numero: "0", numeroDesde: "1" })).toBeNull();
    expect(numeroDeAtributos({ numero: "x", numeroDesde: "1" })).toBeNull();
    expect(numeroDeAtributos({ colorCable: "#7a2230" })).toBeNull();
    expect(numeroDeAtributos(undefined)).toBeNull();
  });

  it("se guarda en la sesión y se recupera igual", () => {
    const datos = new Map<string, string>();
    const a: Almacen = { getItem: (k) => datos.get(k) ?? null, setItem: (k, v) => void datos.set(k, v) };
    expect(leerNumeroGuardado(a)).toBeNull();
    guardarNumero(a, { numero: 9, desde: 42 });
    expect(leerNumeroGuardado(a)).toEqual({ numero: 9, desde: 42 });
    datos.set(CLAVE_NUMERO, "{roto");
    expect(leerNumeroGuardado(a)).toBeNull();
    expect(leerNumeroGuardado(null)).toBeNull();
  });
});

describe("filasFicha y limpiarNumeros", () => {
  it("ordena por número, marca el propio y deja al final los que no tienen número", () => {
    const abonados = [
      { identity: "ab-c", nombre: "Carmen" },
      { identity: "ab-yo", nombre: "Mario" },
      { identity: "ab-x", nombre: "Xenia" },
      { identity: "ab-a", nombre: "Andrés" },
    ];
    const numeros: MapaNumeros = { "ab-c": { numero: 12, desde: 1 }, "ab-a": { numero: 2, desde: 1 }, "ab-yo": { numero: 99, desde: 1 } };
    const filas = filasFicha(abonados, numeros, { identity: "ab-yo", numero: 5 });
    expect(filas.map((f) => [f.nombre, f.numero, f.propia])).toEqual([
      ["Andrés", 2, false],
      ["Mario", 5, true],
      ["Carmen", 12, false],
      ["Xenia", null, false],
    ]);
  });

  it("limpiarNumeros descarta lo que no es válido", () => {
    expect(limpiarNumeros({ a: { numero: 3, desde: 1 }, b: { numero: -1, desde: 1 }, c: null })).toEqual({ a: { numero: 3, desde: 1 } });
    expect(limpiarNumeros("x")).toEqual({});
  });
});
