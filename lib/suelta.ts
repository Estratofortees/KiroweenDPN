import { centroClavija, clavijaCercana } from "./cuerda";
import type { EstadoTablero, Linea, LineaId, Punto } from "./tipos";

export type ResultadoSuelta =
  | { tipo: "desenchufar" }
  | { tipo: "sin_cambio" }
  | { tipo: "enchufar"; linea: LineaId; centro: Punto }
  | { tipo: "rechazado"; motivo: "capacidad"; linea: LineaId };

/** Decisión pura al soltar el extremo del cable. */
export function manejarSuelta(
  extremoActual: Punto,
  lineaOrigen: LineaId | null,
  estado: EstadoTablero,
  lineas: Linea[],
): ResultadoSuelta {
  const clavijas = lineas.map((l) => ({ id: l.id, centro: centroClavija(l) }));
  const id = clavijaCercana(extremoActual, clavijas);
  if (id === null) return { tipo: "desenchufar" };
  if (id === lineaOrigen) return { tipo: "sin_cambio" };
  const linea = lineas.find((l) => l.id === id);
  if (!linea) return { tipo: "desenchufar" };
  const ocupacion = estado.lineas[id]?.abonados.length ?? 0;
  if (ocupacion >= linea.capacidad) return { tipo: "rechazado", motivo: "capacidad", linea: id };
  return { tipo: "enchufar", linea: id, centro: centroClavija(linea) };
}
