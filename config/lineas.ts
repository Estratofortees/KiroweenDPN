import type { Linea } from "@/lib/tipos";

// Nombres provisionales. Los definitivos los aporta Diseño.
export const LINEAS: Linea[] = [
  { id: "L01", nombre: "Tertulia del café", sala: "party-1", color: "#8c2f39", posicion: { fila: 0, columna: 0 }, capacidad: 8 },
  { id: "L02", nombre: "Línea 2", sala: "party-2", color: "#8c2f39", posicion: { fila: 0, columna: 1 }, capacidad: 8 },
  { id: "L03", nombre: "Línea 3", sala: "party-3", color: "#8c2f39", posicion: { fila: 0, columna: 2 }, capacidad: 8 },
  { id: "L04", nombre: "Línea 4", sala: "party-4", color: "#8c2f39", posicion: { fila: 1, columna: 0 }, capacidad: 8 },
  { id: "L05", nombre: "Línea 5", sala: "party-5", color: "#8c2f39", posicion: { fila: 1, columna: 1 }, capacidad: 8 },
  { id: "L06", nombre: "Línea 6", sala: "party-6", color: "#8c2f39", posicion: { fila: 1, columna: 2 }, capacidad: 8 },
];

export const COLORES_CABLE = ["#7a2230", "#2f5233", "#1f3a5f", "#c9a227"]; // granate, verde botella, azul marino, mostaza
