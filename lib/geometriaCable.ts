import type { Punto } from "./tipos";

// Geometría pura del aspecto del cable. Sin React ni DOM. No modifica los puntos de la cuerda.

/**
 * Para cada punto, distancia perpendicular (en píxeles) a la recta entre el primer y el último
 * punto, medida hacia abajo. Vale 0 en los extremos y nunca es negativa: un punto por encima de
 * la recta cuenta como 0. Si los extremos coinciden, se usa la diferencia vertical con el primero.
 */
export function holgura(puntos: Punto[]): number[] {
  const n = puntos.length;
  if (n === 0) return [];
  if (n === 1) return [0];
  const a = puntos[0];
  const b = puntos[n - 1];
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const largo = Math.hypot(dx, dy);
  return puntos.map((p, i) => {
    if (i === 0 || i === n - 1) return 0;
    if (largo === 0) return Math.max(0, p.y - a.y);
    // Normal unitaria de la recta con componente y >= 0 (apunta hacia abajo).
    const signo = dx >= 0 ? 1 : -1;
    const nx = (-dy / largo) * signo;
    const ny = (dx / largo) * signo;
    return Math.max(0, (p.x - a.x) * nx + (p.y - a.y) * ny);
  });
}

/** Proporción del desplazamiento horizontal respecto al vertical (luz arriba a la izquierda). */
export const FACTOR_DERECHA = 0.35;

/**
 * Desplazamiento (dx, dy) de la sombra lejana para cada punto. Vale 0 en los extremos y crece con
 * la holgura (1 px de desplazamiento por píxel de holgura) hasta `maximo`. Siempre hacia abajo y a
 * la derecha. Con un cable casi tenso la separación es mínima.
 */
export function desplazamientoSombra(puntos: Punto[], maximo: number): Punto[] {
  const tope = Math.max(0, maximo);
  return holgura(puntos).map((h) => {
    const dy = Math.min(tope, h);
    return { x: dy * FACTOR_DERECHA, y: dy };
  });
}
