import type { Punto } from "@/lib/tipos";

// Geometría de la Escena de diseño (1280×800). Medida a ojo en Figma, pendiente de confirmar.
export const ESCENA = { ancho: 1280, alto: 800 } as const;
export const PANEL = { x: 108, y: 97, ancho: 1064, alto: 526 } as const;

const COLUMNAS_X = [295, 640, 985] as const;
const FILAS_Y = [291, 531] as const;

/** Desplazamientos verticales de cada pieza respecto al centro de la clavija. */
export const PUESTO = {
  placa: -131,
  lampara: -80,
  pilotos: -38,
  clavija: 0,
  /** El disco de número va a la izquierda de la clavija. */
  discoX: -41.5,
} as const;

/** Ancho de la placa en la rejilla: deja sitio a nombres de hasta 24 caracteres. */
export const PLACA_ANCHO_REJILLA = 220;

function limitar(valor: number, max: number): number {
  return Math.min(Math.max(Math.trunc(valor) || 0, 0), max);
}

/** Centro de la clavija del puesto en `fila` (0-1) y `columna` (0-2). Fuera de rango se ajusta al borde. */
export function centroPuesto(fila: number, columna: number): Punto {
  return { x: COLUMNAS_X[limitar(columna, COLUMNAS_X.length - 1)], y: FILAS_Y[limitar(fila, FILAS_Y.length - 1)] };
}

/** Repisa de cuero bajo el panel, con la barra de latón arriba. */
export const REPISA = { x: 108, y: 636, ancho: 1064, alto: 150, barra: 12 } as const;
/** Boca del pasacables: origen del cordón y sitio de la clavija macho en reposo. */
export const PASACABLES = { x: 640, y: 676 } as const;
/** Tarjeta de abonado mini (esquina superior izquierda) e interruptor de ambiente (centro). */
export const TARJETA_MINI = { x: 140, y: 662, ancho: 200, alto: 104 } as const;
export const INTERRUPTOR = { x: 1120, y: 714 } as const;
/** Cabecera sobre el panel. */
export const CABECERA = { x: 640, y: 40, ancho: 260, alto: 40 } as const;
