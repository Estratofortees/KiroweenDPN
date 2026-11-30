import type { Punto } from "@/lib/tipos";

// Geometría de la Escena de diseño (1280×800). Medida a ojo en Figma, pendiente de confirmar.
export const ESCENA = { ancho: 1280, alto: 800 } as const;

const COLUMNAS_X = [295, 640, 985] as const;
const FILAS_Y = [291, 531] as const;

/** Desplazamientos verticales de cada pieza respecto al centro de la clavija. */
export const PUESTO = {
  placa: -131,
  /** Parte superior del texto de ocupación: y0 + 44 (las filas están en 291 y 531, y0 = 144 y 384). */
  ocupacion: -103,
  lampara: -62,
  pilotos: -33,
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

/** Centro del agujero del pasacables (dibujado en fondos/tablero.png): origen del cordón y sitio de la clavija macho en reposo. */
export const PASACABLES = { x: 812, y: 648 } as const;
/** Papel de la tarjeta de abonado mini (esquina superior izquierda). La imagen empieza 12 px antes. */
export const TARJETA_MINI = { x: 144, y: 675, ancho: 230, alto: 75, textoX: 158, textoY: 685 } as const;
/** Indicación central de la repisa: columna centrada en `centroX` que empieza en `y` (enchufado) o en `yReposo` (cable en la repisa). */
export const INDICACION = { centroX: 640, y: 679, yReposo: 690, ancho: 560, alto: 80 } as const;
/** Esquina superior izquierda de la imagen del interruptor de ambiente. */
export const INTERRUPTOR = { x: 993, y: 688 } as const;
/** Contadores de la cabecera: alineados a la derecha en `x`; `y` es la parte superior de cada texto. */
export const CONTADORES = { x: 1074, yParties: 30, yAbonados: 55 } as const;
/** Esquina superior izquierda de las imágenes del reloj y centro de sus agujas. */
export const RELOJ = { x: 1076, y: 2, centroX: 1124, centroY: 50 } as const;
