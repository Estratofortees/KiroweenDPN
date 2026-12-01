// Limitador de los mensajes "hablando". Lógica pura.
// ActiveSpeakersChanged salta varias veces por segundo con el mismo valor (prueba del sábado):
// solo se envía cuando el valor cambia y como mucho uno cada 250 ms.

export interface Limitador {
  ultimoEnviado: boolean | null;
  ultimoMs: number;
  pendiente: boolean | null;
}

export const INTERVALO_HABLANDO_MS = 250; // 4 envíos por segundo como máximo

export function crearLimitador(): Limitador {
  return { ultimoEnviado: null, ultimoMs: -Infinity, pendiente: null };
}

/** Decide si enviar `valor` ahora. Si toca esperar, lo deja pendiente y dice cuándo reintentar. */
export function decidirEnvio(
  l: Limitador,
  valor: boolean,
  ahora: number,
): { enviar: boolean; limitador: Limitador; reintentarEn: number | null } {
  if (valor === l.ultimoEnviado) {
    return { enviar: false, limitador: { ...l, pendiente: null }, reintentarEn: null }; // sin cambio
  }
  const espera = l.ultimoMs + INTERVALO_HABLANDO_MS - ahora;
  if (espera <= 0) {
    return { enviar: true, limitador: { ultimoEnviado: valor, ultimoMs: ahora, pendiente: null }, reintentarEn: null };
  }
  return { enviar: false, limitador: { ...l, pendiente: valor }, reintentarEn: espera }; // se envía después
}
