export type LineaId = string;

export interface Linea {
  id: LineaId;
  nombre: string;
  sala: string;
  color: string;
  fila: number;
  columna: number;
  capacidad: number;
}

export interface Abonado {
  identity: string;
  nombre: string;
  colorCable: string;
  lineaActual: LineaId | null;
  hablando: boolean;
  silenciado: boolean;
}

export interface EstadoTablero {
  lineas: Record<LineaId, { abonados: Abonado[]; alguienHabla: boolean }>;
}

export interface EventosTablero {
  onEnchufar(lineaId: LineaId): void;
  onDesenchufar(lineaId: LineaId): void;
  onSonido(tipo: "enchufar" | "desenchufar" | "rebote"): void;
}

export type MensajeCentralita =
  | { tipo: "enchufar"; abonado: string; linea: LineaId }
  | { tipo: "desenchufar"; abonado: string; linea: LineaId }
  | { tipo: "hablando"; abonado: string; linea: LineaId; hablando: boolean }
  | { tipo: "estado"; tablero: EstadoTablero }
  | { tipo: "nueva_linea"; id: LineaId; nombre: string };
