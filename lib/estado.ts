import type { EstadoTablero } from "./tipos";
import type { EstadoLampara } from "../components/Lampara";

// Derivación pura del estado visual a partir de EstadoTablero. Sin React ni DOM.

/** Estado de una línea tal como lo define EstadoTablero en lib/tipos.ts. */
export type EstadoLineaTablero = EstadoTablero["lineas"][string];

export const MAX_PILOTOS = 4;

/** Una línea ausente se trata como vacía: apagada. */
export function lamparaDeLinea(
  estado: EstadoLineaTablero | undefined,
): EstadoLampara {
  if (!estado || estado.abonados.length === 0) return "apagada";
  return estado.alguienHabla ? "hablando" : "encendida";
}

/**
 * Color del cable de los abonados de los pilotos encendidos, en orden de llegada.
 * `null` si el abonado no tiene color. Misma longitud que `pilotosDeLinea`.
 */
export function coloresDePilotos(estado: EstadoLineaTablero | undefined): (string | null)[] {
  if (!estado) return [];
  return estado.abonados.slice(0, MAX_PILOTOS).map((a) => a.colorCable || null);
}

/** Una línea ausente se trata como vacía: 0 pilotos. */
export function pilotosDeLinea(
  estado: EstadoLineaTablero | undefined,
): number {
  return Math.min(estado?.abonados.length ?? 0, MAX_PILOTOS);
}
