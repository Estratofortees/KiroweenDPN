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

/** Una línea ausente se trata como vacía: 0 pilotos. */
export function pilotosDeLinea(
  estado: EstadoLineaTablero | undefined,
): number {
  return Math.min(estado?.abonados.length ?? 0, MAX_PILOTOS);
}
