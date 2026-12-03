import { leerNumero, type NumeroAbonado } from "./numeroAbonado";
import type { Linea } from "./tipos";
import { SALA_CENTRALITA } from "./tipos";

// Validación de la petición de token y decisión de acceso por capacidad.
// Lógica pura: sin livekit-server-sdk, para poder probarla sin red.

export interface PeticionToken {
  sala: string; // "centralita" o una de LINEAS[].sala
  nombre: string; // 1..30 caracteres tras trim
  identity: string; // /^[\w-]{1,64}$/
  colorCable: string; // uno de COLORES_CABLE, en minúsculas
  numero?: NumeroAbonado; // número de abonado y cuándo se asignó (opcionales, van juntos)
}

export type ResultadoValidacion = { ok: true; peticion: PeticionToken } | { ok: false; error: string };

export type DecisionAcceso = "permitir" | "llena";

const IDENTITY_VALIDA = /^[\w-]{1,64}$/;
const NOMBRE_MAX = 30;

/** Salas a las que se emiten tokens: "centralita" y las de LINEAS. */
export function salasPermitidas(lineas: Linea[]): Set<string> {
  return new Set([SALA_CENTRALITA, ...lineas.map((l) => l.sala)]);
}

/** Nunca lanza: cualquier entrada rara se rechaza con ok: false. */
export function validarPeticionToken(
  cuerpo: unknown,
  lineas: Linea[],
  colores: readonly string[],
): ResultadoValidacion {
  if (typeof cuerpo !== "object" || cuerpo === null) return { ok: false, error: "cuerpo" };
  const c = cuerpo as Record<string, unknown>;
  const { sala, nombre, identity, colorCable, numero, numeroDesde } = c;

  if (typeof sala !== "string" || !salasPermitidas(lineas).has(sala)) return { ok: false, error: "sala" };
  if (typeof nombre !== "string") return { ok: false, error: "nombre" };
  const limpio = nombre.trim();
  if (limpio.length < 1 || limpio.length > NOMBRE_MAX) return { ok: false, error: "nombre" };
  if (typeof identity !== "string" || !IDENTITY_VALIDA.test(identity)) return { ok: false, error: "identity" };
  if (typeof colorCable !== "string") return { ok: false, error: "color" };
  const color = colorCable.toLowerCase();
  if (!colores.some((x) => x.toLowerCase() === color)) return { ok: false, error: "color" };

  if (numero === undefined && numeroDesde === undefined) {
    return { ok: true, peticion: { sala, nombre: limpio, identity, colorCable: color } };
  }
  const n = leerNumero(numero, numeroDesde);
  if (!n) return { ok: false, error: "numero" };
  return { ok: true, peticion: { sala, nombre: limpio, identity, colorCable: color, numero: n } };
}

/** `ocupantes`: identities ya en la sala. Si `identity` ya está dentro (reconexión), se permite. */
export function decidirAcceso(ocupantes: string[], identity: string, capacidad: number): DecisionAcceso {
  const unicos = new Set(ocupantes);
  if (unicos.has(identity)) return "permitir";
  return unicos.size < capacidad ? "permitir" : "llena";
}

/** Capacidad de una sala: la de su línea; "centralita" no tiene límite propio. */
export function capacidadDeSala(sala: string, lineas: Linea[]): number {
  return lineas.find((l) => l.sala === sala)?.capacidad ?? Infinity;
}
