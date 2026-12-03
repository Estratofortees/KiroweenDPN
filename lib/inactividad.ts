// Auto-desconexión de la party para no gastar minutos de LiveKit sin querer. Lógica pura.
// LiveKit Cloud cobra cada minuto que un participante está conectado, aunque esté solo o en silencio.

/** Solo en la party durante este tiempo → se desenchufa. */
export const SOLO_MAX_MS = 3 * 60_000;
/** Nadie habla en la party ni se toca el tablero durante este tiempo → se desenchufa. */
export const INACTIVO_MAX_MS = 10 * 60_000;
/** Cada cuánto lo comprueba el hook. */
export const COMPROBAR_INACTIVIDAD_MS = 15_000;

export interface Vigilancia {
  /** ms desde que no hay nadie más en la party; null si hay alguien. */
  soloDesde: number | null;
  /** ms de la última actividad: alguien habla en la party o el usuario toca el tablero. */
  ultimaActividad: number;
}

export type MotivoCorte = "solo" | "inactivo";

export function crearVigilancia(ahora: number, otros: number): Vigilancia {
  return { soloDesde: otros === 0 ? ahora : null, ultimaActividad: ahora };
}

/** Cambia el número de otros participantes en la party. */
export function alCambiarOtros(v: Vigilancia, otros: number, ahora: number): Vigilancia {
  if (otros > 0) return v.soloDesde === null ? v : { ...v, soloDesde: null };
  return v.soloDesde === null ? { ...v, soloDesde: ahora } : v;
}

export function alActividad(v: Vigilancia, ahora: number): Vigilancia {
  return { ...v, ultimaActividad: ahora };
}

/** ¿Hay que desenchufar? "solo" tiene prioridad sobre "inactivo". */
export function motivoCorte(
  v: Vigilancia,
  ahora: number,
  limites: { soloMs: number; inactivoMs: number } = { soloMs: SOLO_MAX_MS, inactivoMs: INACTIVO_MAX_MS },
): MotivoCorte | null {
  if (v.soloDesde !== null && ahora - v.soloDesde >= limites.soloMs) return "solo";
  if (ahora - v.ultimaActividad >= limites.inactivoMs) return "inactivo";
  return null;
}
