import type { Linea, Punto } from "./tipos";
import { RADIO_ENCAJE_PX } from "./tipos";

// Simulación de cuerda (Verlet). Lógica pura, sin React ni DOM.

export interface Cuerda {
  puntos: Punto[];
  anteriores: Punto[];
  longitudSegmento: number;
}

export interface OpcionesCuerda {
  gravedad: number;
  amortiguacion: number; // 0..1
  iteraciones: number;
}

export const OPCIONES_POR_DEFECTO: OpcionesCuerda = {
  gravedad: 0.5,
  amortiguacion: 0.98,
  iteraciones: 8,
};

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
  const longitud = Math.hypot(extremo.x - origen.x, extremo.y - origen.y);
  return {
    puntos,
    anteriores: puntos.map((p) => ({ ...p })),
    longitudSegmento: (longitud * 1.1) / (numPuntos - 1),
  };
}

/** Avanza un paso. El primer punto queda fijo en `origen`, el último en `extremo`. */
export function pasoCuerda(
  cuerda: Cuerda,
  origen: Punto,
  extremo: Punto,
  opciones: OpcionesCuerda = OPCIONES_POR_DEFECTO,
): void {
  const { puntos, anteriores, longitudSegmento } = cuerda;
  const n = puntos.length;

  for (let i = 1; i < n - 1; i++) {
    const p = puntos[i];
    const a = anteriores[i];
    const vx = (p.x - a.x) * opciones.amortiguacion;
    const vy = (p.y - a.y) * opciones.amortiguacion;
    a.x = p.x;
    a.y = p.y;
    p.x += vx;
    p.y += vy + opciones.gravedad;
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

/** Centro de la clavija de una línea en el espacio del Tablero (1280x720, rejilla 3x2). */
export function centroClavija(linea: Linea): Punto {
  return { x: 240 + linea.columna * 400, y: 160 + linea.fila * 200 };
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
