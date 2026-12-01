import type { Linea, LineaId, MotivoEnchufe, ResultadoEnchufe } from "./tipos";

// Cola de la sesión de voz: ordena enchufar y desenchufar y garantiza una sola sala de party a la vez.
// No conoce React ni livekit-client: recibe la función `conectar` desde fuera (lib/party.ts).

/** Fallo de /api/token. 409 → "llena", 400 → "no_valida", el resto → "sin_servicio". */
export class ErrorToken extends Error {
  constructor(public motivo: "llena" | "no_valida" | "sin_servicio") {
    super(motivo);
    this.name = "ErrorToken";
  }
}

/** Sala llena detectada al conectar: LiveKit rechaza por maxParticipants, o debeCeder tras una carrera. */
export class ErrorSalaLlena extends Error {
  constructor() {
    super("sala llena");
    this.name = "ErrorSalaLlena";
  }
}

/** El micrófono falló (NotAllowedError, NotFoundError, NotReadableError). La sala ya se ha cerrado. */
export class ErrorMicro extends Error {
  constructor(public causa: string) {
    super(causa);
    this.name = "ErrorMicro";
  }
}

/**
 * Traduce un error de conexión al motivo del contrato:
 * - ErrorToken("llena") o ErrorSalaLlena → "llena"
 * - ErrorMicro                          → "microfono"
 * - todo lo demás                       → "conexion"
 */
export function motivoDeError(e: unknown): MotivoEnchufe {
  if (e instanceof ErrorSalaLlena) return "llena";
  if (e instanceof ErrorToken && e.motivo === "llena") return "llena";
  if (e instanceof ErrorMicro) return "microfono";
  return "conexion";
}

export interface ConexionParty {
  salir(): Promise<void>;
}

export interface DepsSesion {
  /** Lanza ErrorToken / ErrorSalaLlena / ErrorMicro / Error. */
  conectar(linea: Linea): Promise<ConexionParty>;
}

/** Eventos para la presencia (publicar en centralita). Los fallos de enchufe van en el resultado. */
export type EventoSesion =
  | { tipo: "conectado"; linea: LineaId }
  | { tipo: "desconectado"; linea: LineaId }
  | { tipo: "cortado"; linea: LineaId }; // Disconnected no pedido

export interface SesionVoz {
  /** Resuelve siempre (nunca rechaza). Un intento superado por otro gesto resuelve "conexion"; el tablero lo ignora. */
  enchufar(linea: LineaId): Promise<ResultadoEnchufe>;
  desenchufar(): Promise<void>;
  /** La conexión actual se ha cortado (lo llama el adaptador). */
  cortada(): void;
  lineaActual(): LineaId | null;
  cerrar(): Promise<void>;
}

const VIEJO: ResultadoEnchufe = { ok: false, motivo: "conexion" };

export function crearSesionVoz(lineas: Linea[], deps: DepsSesion, alEvento: (e: EventoSesion) => void): SesionVoz {
  let cola: Promise<unknown> = Promise.resolve();
  let actual: { linea: LineaId; conexion: ConexionParty } | null = null;
  let generacion = 0; // sube con cada gesto; un resultado de una generación vieja se descarta

  // Cada operación se ejecuta cuando termina la anterior.
  function enCola<T>(op: () => Promise<T>): Promise<T> {
    const r = cola.then(op, op);
    cola = r.catch(() => undefined);
    return r;
  }

  async function salirDeActual(): Promise<void> {
    if (!actual) return;
    const { linea, conexion } = actual;
    actual = null;
    await conexion.salir().catch(() => undefined); // salir nunca falla hacia fuera
    alEvento({ tipo: "desconectado", linea });
  }

  return {
    enchufar(id) {
      const g = ++generacion;
      return enCola(async (): Promise<ResultadoEnchufe> => {
        if (actual?.linea === id) return { ok: true }; // ya está dentro
        await salirDeActual(); // primero sale de la anterior
        if (g !== generacion) return VIEJO; // otro gesto llegó después
        const linea = lineas.find((l) => l.id === id);
        if (!linea) return { ok: false, motivo: "conexion" };
        try {
          const conexion = await deps.conectar(linea);
          if (g !== generacion) {
            await conexion.salir().catch(() => undefined); // llegó tarde: se descarta sin anunciarlo
            return VIEJO;
          }
          actual = { linea: id, conexion };
          alEvento({ tipo: "conectado", linea: id }); // el hook aplica el estado antes de resolver
          return { ok: true };
        } catch (e) {
          return { ok: false, motivo: motivoDeError(e) };
        }
      }).catch((): ResultadoEnchufe => ({ ok: false, motivo: "conexion" }));
    },
    desenchufar() {
      ++generacion;
      return enCola(salirDeActual);
    },
    cortada() {
      const linea = actual?.linea;
      if (!linea) return;
      actual = null; // la sala ya está cerrada
      alEvento({ tipo: "cortado", linea });
    },
    lineaActual: () => actual?.linea ?? null,
    cerrar() {
      ++generacion;
      return enCola(salirDeActual);
    },
  };
}
