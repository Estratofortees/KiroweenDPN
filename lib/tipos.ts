// Contrato compartido entre tablero, cable y red. Cambiarlo afecta a los tres.

export interface Punto {
  x: number;
  y: number;
}

export interface Linea {
  id: string; // "L01"
  nombre: string; // "Tertulia del café"
  sala: string; // nombre de la sala de LiveKit
  color: string;
  posicion: { fila: number; columna: number };
  capacidad: number; // por defecto 8
}

export interface Abonado {
  identity: string;
  nombre: string;
  lineaActual: string | null;
  hablando: boolean;
  silenciado: boolean;
}

export interface Cable {
  abonado: string;
  color: string;
  extremo: Punto; // mientras se arrastra
  linea: string | null; // cuando está enchufado
}

/** Por línea: abonados dentro y quién habla. */
export interface EstadoLinea {
  abonados: string[]; // identities
  hablando: string[]; // identities
}
export type EstadoTablero = Record<string, EstadoLinea>;

// Mensajes de la sala "centralita" (publishData, modo fiable).
export type MensajeCentralita =
  | { tipo: "enchufar"; abonado: string; linea: string }
  | { tipo: "desenchufar"; abonado: string; linea: string }
  | { tipo: "hablando"; abonado: string; linea: string; valor: boolean }
  | { tipo: "estado"; estado: EstadoTablero }
  | { tipo: "nueva_linea"; id: string; nombre: string }; // P1

export const SALA_CENTRALITA = "centralita";
export const RADIO_ENCAJE_PX = 40;
