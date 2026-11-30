import type { Linea, Punto } from "./tipos";
import { RADIO_ENCAJE_PX } from "./tipos";

// Simulación de cuerda (Verlet). Lógica pura, sin React ni DOM.

export interface Cuerda {
  puntos: Punto[];
  anteriores: Punto[];
  longitudSegmento: number;
}

export interface OpcionesCuerda {
  /** Gravedad por paso de un punto que representa `tramoReferencia` px de cordón. */
  gravedad: number;
  amortiguacion: number; // 0..1
  iteraciones: number;
  /** Cordón sobrante que deja el contrapeso en un tramo horizontal (0.01 = 1 %). */
  holgura: number;
  /** Largo de tramo (px) al que se aplica la gravedad completa; los tramos más cortos pesan menos. */
  tramoReferencia: number;
  /** Fracción (0..1) con que la tensión endereza cada punto en cada paso. */
  tension: number;
}

export const OPCIONES_POR_DEFECTO: OpcionesCuerda = {
  gravedad: 0.5,
  amortiguacion: 0.94,
  iteraciones: 12,
  holgura: 0.01,
  tramoReferencia: 150,
  tension: 0.3,
};

/**
 * Longitud de reposo de cada tramo. El contrapeso de la repisa recoge o suelta cordón para que
 * siga tenso: el largo total es la distancia entre extremos más una holgura que se reduce a cero
 * cuando el cordón está vertical (ahí la gravedad no lo hace caer hacia un lado).
 */
export function longitudReposo(
  origen: Punto,
  extremo: Punto,
  numPuntos: number,
  holgura: number = OPCIONES_POR_DEFECTO.holgura,
): number {
  const dx = extremo.x - origen.x;
  const dy = extremo.y - origen.y;
  const distancia = Math.hypot(dx, dy);
  if (distancia === 0 || numPuntos < 2) return 0;
  const coseno = dx / distancia;
  return (distancia * (1 + holgura * coseno * coseno)) / (numPuntos - 1);
}

export function crearCuerda(
  origen: Punto,
  extremo: Punto,
  numPuntos = 12,
): Cuerda {
  const puntos: Punto[] = [];
  for (let i = 0; i < numPuntos; i++) {
    const t = i / (numPuntos - 1);
    puntos.push({
      x: origen.x + (extremo.x - origen.x) * t,
      y: origen.y + (extremo.y - origen.y) * t,
    });
  }
  return {
    puntos,
    anteriores: puntos.map((p) => ({ ...p })),
    longitudSegmento: longitudReposo(origen, extremo, numPuntos),
  };
}

/**
 * Avanza un paso. El primer punto queda fijo en `origen`, el último en `extremo`.
 * La longitud de reposo se recalcula en cada paso con la distancia actual (contrapeso).
 */
export function pasoCuerda(
  cuerda: Cuerda,
  origen: Punto,
  extremo: Punto,
  opciones: OpcionesCuerda = OPCIONES_POR_DEFECTO,
): void {
  const { puntos, anteriores } = cuerda;
  const n = puntos.length;
  const longitudSegmento = longitudReposo(origen, extremo, n, opciones.holgura);
  cuerda.longitudSegmento = longitudSegmento;
  const gravedad = opciones.gravedad * Math.min(1, longitudSegmento / opciones.tramoReferencia);

  for (let i = 1; i < n - 1; i++) {
    const p = puntos[i];
    const a = anteriores[i];
    const vx = (p.x - a.x) * opciones.amortiguacion;
    const vy = (p.y - a.y) * opciones.amortiguacion;
    a.x = p.x;
    a.y = p.y;
    p.x += vx;
    p.y += vy + gravedad;
  }

  puntos[0] = { ...origen };
  puntos[n - 1] = { ...extremo };

  for (let it = 0; it < opciones.iteraciones; it++) {
    for (let i = 0; i < n - 1; i++) {
      const p1 = puntos[i];
      const p2 = puntos[i + 1];
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const dist = Math.hypot(dx, dy) || 0.0001;
      const dif = (dist - longitudSegmento) / dist / 2;
      const fijo1 = i === 0;
      const fijo2 = i + 1 === n - 1;
      if (!fijo1) {
        p1.x += dx * dif * (fijo2 ? 2 : 1);
        p1.y += dy * dif * (fijo2 ? 2 : 1);
      }
      if (!fijo2) {
        p2.x -= dx * dif * (fijo1 ? 2 : 1);
        p2.y -= dy * dif * (fijo1 ? 2 : 1);
      }
    }
  }

  // Tensión del contrapeso: lleva cada punto hacia el centro de sus vecinos. Mantiene el
  // cordón recto cuando está vertical y amortigua el zigzag que deja la resolución por tramos.
  for (let i = 1; i < n - 1; i++) {
    const a = puntos[i - 1];
    const b = puntos[i + 1];
    const p = puntos[i];
    p.x += ((a.x + b.x) / 2 - p.x) * opciones.tension;
    p.y += ((a.y + b.y) / 2 - p.y) * opciones.tension;
  }
}


/** Devuelve el id de la clavija más cercana dentro del radio, o null. */
export function clavijaCercana(
  extremo: Punto,
  clavijas: { id: string; centro: Punto }[],
  radio: number = RADIO_ENCAJE_PX,
): string | null {
  let mejor: string | null = null;
  let mejorDist = radio;
  for (const c of clavijas) {
    const d = Math.hypot(c.centro.x - extremo.x, c.centro.y - extremo.y);
    if (d <= mejorDist) {
      mejor = c.id;
      mejorDist = d;
    }
  }
  return mejor;
}

/** Convierte los puntos en un path SVG suave. */
export function caminoSvg(puntos: Punto[]): string {
  if (puntos.length === 0) return "";
  const [p0, ...resto] = puntos;
  return resto.reduce((d, p) => `${d} L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`, `M ${p0.x.toFixed(1)} ${p0.y.toFixed(1)}`);
}

/** Lienzo de diseño del Tablero (Escena de Figma). */
export const ANCHO_TABLERO = 1280;
export const ALTO_TABLERO = 800;

// Rejilla 3x2 sobre el panel de la Escena. Debe coincidir con components/visual/geometriaPuesto.ts
// (lo comprueba lib/geometria.test.ts).
const COLUMNAS_X = [295, 640, 985] as const;
const FILAS_Y = [291, 531] as const;

function limitar(valor: number, max: number): number {
  return Math.min(Math.max(Math.trunc(valor) || 0, 0), max);
}

/** Centro de la clavija de una línea en el espacio del Tablero (1280x800, rejilla 3x2). */
export function centroClavija(linea: Pick<Linea, "fila" | "columna">): Punto {
  return {
    x: COLUMNAS_X[limitar(linea.columna, COLUMNAS_X.length - 1)],
    y: FILAS_Y[limitar(linea.fila, FILAS_Y.length - 1)],
  };
}

/**
 * Convierte coordenadas de cliente al espacio del Tablero (ancho x alto)
 * escalando linealmente a través del rectángulo delimitador.
 */
export function convertirCoordenadas(
  evento: { clientX: number; clientY: number },
  rect: DOMRect,
  ancho: number,
  alto: number,
): Punto {
  return {
    x: ((evento.clientX - rect.left) / rect.width) * ancho,
    y: ((evento.clientY - rect.top) / rect.height) * alto,
  };
}

export type { Linea };
