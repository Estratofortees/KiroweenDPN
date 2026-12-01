import type { Linea } from "@/lib/tipos";

export const LINEAS: Linea[] = [
  { id: "L01", nombre: "Tertulia del café", sala: "party-1", color: "#8c2f39", fila: 0, columna: 0, capacidad: 4 },
  { id: "L02", nombre: "Línea de Gran Vía", sala: "party-2", color: "#8c2f39", fila: 0, columna: 1, capacidad: 4 },
  { id: "L03", nombre: "Radio galena", sala: "party-3", color: "#8c2f39", fila: 0, columna: 2, capacidad: 4 },
  { id: "L04", nombre: "Sobremesa", sala: "party-4", color: "#8c2f39", fila: 1, columna: 0, capacidad: 4 },
  { id: "L05", nombre: "Conferencia", sala: "party-5", color: "#8c2f39", fila: 1, columna: 1, capacidad: 4 },
  { id: "L06", nombre: "Turno de noche", sala: "party-6", color: "#8c2f39", fila: 1, columna: 2, capacidad: 4 },
];

export const COLORES_CABLE = ["#7a2230", "#2f5d3a", "#1f3a5f", "#c9a227"]; // granate, verde botella, azul marino, mostaza
/** Nombre de cada color de `COLORES_CABLE`, en el mismo orden, tal como se escribe en la interfaz. */
export const NOMBRES_COLOR_CABLE = ["granate", "verde botella", "azul marino", "mostaza"] as const;
