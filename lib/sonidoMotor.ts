// Envoltorio de Web Audio. Solo toca el AudioContext; no depende de React.
// Si Web Audio o los archivos no están disponibles, funciona en silencio sin lanzar errores.

export type NombreArchivo = "enchufar" | "desenchufar" | "conexion" | "timbre" | "ambiente";
export type SonidoAccion = "enchufar" | "desenchufar" | "rebote" | "conexion" | "timbre";

export const ARCHIVOS: NombreArchivo[] = ["enchufar", "desenchufar", "conexion", "timbre", "ambiente"];
export const GANANCIA_AMBIENTE = 0.05;
export const FUNDIDO_AMBIENTE_S = 1.5;

// Parte mínima de Web Audio que usa el motor (permite simularla en los tests).
export interface ParametroLike {
  value: number;
  setValueAtTime(valor: number, t: number): unknown;
  linearRampToValueAtTime(valor: number, t: number): unknown;
}
export interface NodoLike {
  connect(destino: unknown): unknown;
}
export interface GananciaLike extends NodoLike {
  gain: ParametroLike;
}
export interface FuenteLike extends NodoLike {
  buffer: unknown;
  loop: boolean;
  playbackRate: { value: number };
  start(cuando?: number): void;
  stop(cuando?: number): void;
}
export interface ContextoLike {
  currentTime: number;
  state: string;
  destination: unknown;
  resume(): Promise<void>;
  decodeAudioData(datos: ArrayBuffer): Promise<unknown>;
  createBufferSource(): FuenteLike;
  createGain(): GananciaLike;
}

export interface DependenciasMotor {
  /** Devuelve un contexto de audio o null si el navegador no ofrece Web Audio. */
  crearContexto: () => ContextoLike | null;
  /** Descarga un archivo; devuelve null si falta. */
  cargar: (nombre: NombreArchivo) => Promise<ArrayBuffer | null>;
  /** Reloj para medir la latencia del código (por defecto performance.now). */
  ahora: () => number;
}

function contextoDelNavegador(): ContextoLike | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    AudioContext?: new () => ContextoLike;
    webkitAudioContext?: new () => ContextoLike;
  };
  const Ctor = w.AudioContext ?? w.webkitAudioContext;
  if (!Ctor) return null;
  try {
    return new Ctor();
  } catch {
    return null;
  }
}

/** Sonidos definitivos añadidos a mano. Tienen prioridad sobre los demás archivos del mismo sonido. */
const ARCHIVOS_DEFINITIVOS: Partial<Record<NombreArchivo, string>> = {
  enchufar: "enchufarv2.wav",
};

/**
 * Busca primero el sonido definitivo (el de `ARCHIVOS_DEFINITIVOS` o un `.mp3` de Freesound) y,
 * si no está, el provisional generado por `scripts/generar-sonidos.cjs` (`.wav`).
 */
async function cargarDePublic(nombre: NombreArchivo): Promise<ArrayBuffer | null> {
  const definitivo = ARCHIVOS_DEFINITIVOS[nombre];
  const candidatos = [...(definitivo ? [definitivo] : []), `${nombre}.mp3`, `${nombre}.wav`];
  for (const archivo of candidatos) {
    try {
      const r = await fetch(`/sonidos/${archivo}`);
      if (r.ok) return await r.arrayBuffer();
    } catch {
      /* se prueba el siguiente formato */
    }
  }
  return null;
}

const DEPENDENCIAS_POR_DEFECTO: DependenciasMotor = {
  crearContexto: contextoDelNavegador,
  cargar: cargarDePublic,
  ahora: () => (typeof performance !== "undefined" ? performance.now() : Date.now()),
};

export interface MotorSonido {
  /**
   * Descarga y decodifica los archivos (por defecto, todos). Los que falten, no se decodifiquen
   * o ya estén cargados se omiten.
   */
  precargar(nombres?: readonly NombreArchivo[]): Promise<void>;
  /** Reproduce un sonido ya decodificado. Devuelve false si no pudo (sin buffer, sin audio). */
  reproducir(sonido: SonidoAccion): boolean;
  /** Primer pointerdown o keydown: activa el contexto y arranca el ambiente si procede. */
  primerGesto(): void;
  fijarAmbiente(activo: boolean): void;
  readonly ambienteActivo: boolean;
  /** Milisegundos entre la última llamada a `reproducir` y su `start()`. */
  readonly ultimaLatenciaMs: number | null;
}

export function crearMotorSonido(deps: Partial<DependenciasMotor> = {}): MotorSonido {
  const d: DependenciasMotor = { ...DEPENDENCIAS_POR_DEFECTO, ...deps };
  let contexto: ContextoLike | null = null;
  let contextoCreado = false;
  const buffers = new Map<NombreArchivo, unknown>();
  let ambienteDeseado = true;
  let gestoHecho = false;
  let ambiente: { fuente: FuenteLike; ganancia: GananciaLike } | null = null;
  let latencia: number | null = null;

  function obtenerContexto(): ContextoLike | null {
    if (!contextoCreado) {
      contextoCreado = true;
      try {
        contexto = d.crearContexto();
      } catch {
        contexto = null;
      }
    }
    return contexto;
  }

  function iniciarAmbiente(): void {
    const ctx = obtenerContexto();
    const buffer = buffers.get("ambiente");
    if (!ctx || !buffer || ambiente || !gestoHecho || !ambienteDeseado) return;
    try {
      const fuente = ctx.createBufferSource();
      const ganancia = ctx.createGain();
      fuente.buffer = buffer;
      fuente.loop = true;
      const t = ctx.currentTime;
      ganancia.gain.setValueAtTime(0, t);
      ganancia.gain.linearRampToValueAtTime(GANANCIA_AMBIENTE, t + FUNDIDO_AMBIENTE_S);
      fuente.connect(ganancia);
      ganancia.connect(ctx.destination);
      fuente.start();
      ambiente = { fuente, ganancia };
    } catch {
      ambiente = null;
    }
  }

  function detenerAmbiente(): void {
    if (!ambiente) return;
    try {
      ambiente.fuente.stop();
    } catch {
      /* ya detenido */
    }
    ambiente = null;
  }

  return {
    async precargar(nombres = ARCHIVOS) {
      const ctx = obtenerContexto();
      if (!ctx) return;
      await Promise.all(
        nombres.map(async (nombre) => {
          if (buffers.has(nombre)) return;
          try {
            const datos = await d.cargar(nombre);
            if (!datos) return;
            buffers.set(nombre, await ctx.decodeAudioData(datos));
          } catch {
            /* archivo ausente o no decodificable: se omite */
          }
        }),
      );
      iniciarAmbiente(); // por si el primer gesto llegó antes de terminar la carga
    },

    reproducir(sonido) {
      const ctx = obtenerContexto();
      if (!ctx) return false;
      const archivo: NombreArchivo = sonido === "rebote" ? "desenchufar" : sonido;
      const buffer = buffers.get(archivo);
      if (!buffer) return false;
      const inicio = d.ahora();
      try {
        const fuente = ctx.createBufferSource();
        const ganancia = ctx.createGain();
        fuente.buffer = buffer;
        if (sonido === "rebote") {
          fuente.playbackRate.value = 0.8;
          ganancia.gain.value = 0.4;
        }
        fuente.connect(ganancia);
        ganancia.connect(ctx.destination);
        fuente.start();
        latencia = d.ahora() - inicio;
        return true;
      } catch {
        return false;
      }
    },

    primerGesto() {
      if (gestoHecho) return;
      gestoHecho = true;
      const ctx = obtenerContexto();
      if (ctx && ctx.state === "suspended") ctx.resume().catch(() => undefined);
      iniciarAmbiente();
    },

    fijarAmbiente(activo) {
      ambienteDeseado = activo;
      if (activo) iniciarAmbiente();
      else detenerAmbiente();
    },

    get ambienteActivo() {
      return ambienteDeseado;
    },

    get ultimaLatenciaMs() {
      return latencia;
    },
  };
}
