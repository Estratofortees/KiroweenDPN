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
  capacidad: number; // por defecto 8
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

export interface EventosTablero {
  onEnchufar(lineaId: LineaId): void;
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
