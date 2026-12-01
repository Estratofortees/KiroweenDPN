// Contrato compartido entre tablero, cable y red. Cambiarlo afecta a los tres.

export interface Punto {
  x: number;
  y: number;
}

export type LineaId = string;

export interface Linea {
  id: LineaId; // "L01"
  nombre: string; // "Tertulia del café"
  sala: string; // nombre de la sala de LiveKit
  color: string;
  fila: number;
  columna: number;
  capacidad: number; // 4 abonados por party
}

export interface Abonado {
  identity: string;
  nombre: string;
  colorCable: string;
  lineaActual: LineaId | null;
  hablando: boolean;
  silenciado: boolean;
}

export interface Cable {
  abonado: string;
  color: string;
  extremo: Punto; // mientras se arrastra
  linea: LineaId | null; // cuando está enchufado
}

/** Por línea: abonados dentro y quién habla. */
export interface EstadoLinea {
  abonados: string[]; // identities
  hablando: string[]; // identities
}

export interface EstadoTablero {
  lineas: Record<LineaId, { abonados: Abonado[]; alguienHabla: boolean }>;
}

/**
 * Resultado de intentar entrar en la party de una línea.
 * - ok: true  → el abonado está dentro con el micrófono abierto.
 * - ok: false → no ha entrado. El tablero devuelve el cable a la repisa, suena "rebote"
 *   y la lámpara de la línea parpadea «comunica».
 *   - "llena":     la party ya tiene `capacidad` abonados (409 de /api/token o LiveKit la rechaza).
 *   - "microfono": el navegador no da micrófono (permiso denegado, no hay o está ocupado).
 *   - "conexion":  fallo de red, de /api/token (400/5xx) o de LiveKit al conectar.
 */
export type ResultadoEnchufe = { ok: true } | { ok: false; motivo: "llena" | "microfono" | "conexion" };
export type MotivoEnchufe = Extract<ResultadoEnchufe, { ok: false }>["motivo"];

export interface EventosTablero {
  /** Pide entrar en la línea. La promesa se resuelve (no se rechaza) cuando se sabe si se ha entrado. */
  onEnchufar(lineaId: LineaId): Promise<ResultadoEnchufe>;
  onDesenchufar(lineaId: LineaId): void;
  onSonido(tipo: "enchufar" | "desenchufar" | "rebote"): void;
}

// Mensajes de la sala "centralita" (publishData, modo fiable).
export type MensajeCentralita =
  | { tipo: "enchufar"; abonado: string; linea: LineaId }
  | { tipo: "desenchufar"; abonado: string; linea: LineaId }
  | { tipo: "hablando"; abonado: string; linea: LineaId; hablando: boolean }
  | { tipo: "estado"; tablero: EstadoTablero }
  | { tipo: "nueva_linea"; id: LineaId; nombre: string }; // P1

export const SALA_CENTRALITA = "centralita";
export const RADIO_ENCAJE_PX = 40;
