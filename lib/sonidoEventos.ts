import type { EstadoTablero, LineaId } from "./tipos";

// Deduce sonidos a partir de la diferencia entre dos EstadoTablero. Lógica pura.

export type SonidoDeEstado = "conexion" | "timbre";

function lineaDe(estado: EstadoTablero, identity: string): LineaId | null {
  for (const [id, linea] of Object.entries(estado.lineas)) {
    if (linea.abonados.some((a) => a.identity === identity)) return id;
  }
  return null;
}

/**
 * - `conexion`: el abonado propio aparece en una línea donde antes no estaba.
 * - `timbre`: en la línea donde ya estaba el propio, entra otro abonado.
 * Si el propio acaba de entrar, solo suena `conexion` (no hay timbre por quienes ya estaban).
 * Sin estado anterior (primera carga) no suena nada.
 */
export function sonidosPorCambio(
  antes: EstadoTablero | null,
  despues: EstadoTablero,
  miIdentity: string,
): SonidoDeEstado[] {
  if (!antes) return [];
  const lineaAntes = lineaDe(antes, miIdentity);
  const lineaDespues = lineaDe(despues, miIdentity);
  if (lineaDespues === null) return [];
  if (lineaAntes !== lineaDespues) return ["conexion"];

  const previos = new Set((antes.lineas[lineaDespues]?.abonados ?? []).map((a) => a.identity));
  const entraOtro = (despues.lineas[lineaDespues]?.abonados ?? []).some(
    (a) => a.identity !== miIdentity && !previos.has(a.identity),
  );
  return entraOtro ? ["timbre"] : [];
}
