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
  /** Velocidad que conserva cada punto de un paso al siguiente (0..1). Más bajo = cordón más pesado y quieto. */
  amortiguacion: number;
  iteraciones: number;
  /** Cordón sobrante que deja el contrapeso en un tramo horizontal (0.01 = 1 %). */
  holgura: number;
  /** Largo de tramo (px) al que se aplica la gravedad completa; los tramos más cortos pesan menos. */
  tramoReferencia: number;
  /** Fracción (0..1) con que la tensión endereza cada punto en cada paso. */
  tension: number;
  /** Rigidez (0..1) con que el cordón sale vertical hacia abajo de la clavija. */
  salidaClavija: number;
  /** Rigidez (0..1) con que el cordón entra vertical en el pasacables. */
  entradaPasacables: number;
  /** Desplazamiento máximo de un punto en un paso (px). Evita latigazos al encajar. */
  velocidadMaxima: number;
  /** Rigidez a la flexión (0..1): reparte los giros en curvas en vez de codos. */
  flexion: number;
}
export const OPCIONES_POR_DEFECTO: OpcionesCuerda = {
  gravedad: 0.5,
  amortiguacion: 0.8,
  iteraciones: 30,
  holgura: 0.01,
  tramoReferencia: 150,
  tension: 0.15,
  salidaClavija: 0.2,
  entradaPasacables: 0.15,
  velocidadMaxima: 18,
  flexion: 0.4,
};
/** Duración de un paso de la simulación: pasos fijos, sea la pantalla de 60 o de 120 Hz. */
export const PASO_CUERDA_MS = 1000 / 60;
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
  numPuntos = 20,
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

function repartirCurvatura(puntos: Punto[], fuerza: number, tramo: number): void {
  const n = puntos.length;
  const ext: Punto[] = [
    { x: puntos[0].x, y: puntos[0].y + tramo }, // por debajo del pasacables
    ...puntos,
    { x: puntos[n - 1].x, y: puntos[n - 1].y - tramo }, // por encima de la clavija
  ];
  const cx: number[] = new Array(n).fill(0);
  const cy: number[] = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    cx[i] = ext[i + 1].x - (ext[i].x + ext[i + 2].x) / 2;
    cy[i] = ext[i + 1].y - (ext[i].y + ext[i + 2].y) / 2;
  }
  for (let i = 1; i < n - 1; i++) {
    puntos[i].x -= (cx[i] - (cx[i - 1] + cx[i + 1]) / 2) * fuerza;
    puntos[i].y -= (cy[i] - (cy[i - 1] + cy[i + 1]) / 2) * fuerza;
  }
}
function atraer(p: Punto, objetivo: Punto, fuerza: number): void {
  p.x += (objetivo.x - p.x) * fuerza;
  p.y += (objetivo.y - p.y) * fuerza;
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
  const vMax = opciones.velocidadMaxima;
  for (let i = 1; i < n - 1; i++) {
    const p = puntos[i];
    const a = anteriores[i];
    let vx = (p.x - a.x) * opciones.amortiguacion;
    let vy = (p.y - a.y) * opciones.amortiguacion;
    const v = Math.hypot(vx, vy);
    if (v > vMax) { vx *= vMax / v; vy *= vMax / v; }
    a.x = p.x;
    a.y = p.y;
    p.x += vx;
    p.y += vy + gravedad;
  }
  puntos[0] = { ...origen };
  puntos[n - 1] = { ...extremo };
  const salida: Punto = { x: extremo.x, y: extremo.y + longitudSegmento };
  const entrada: Punto = { x: origen.x, y: origen.y - longitudSegmento };
  const reparto = 1 / opciones.iteraciones;
  /** Una pasada de restricciones de longitud. Devuelve el peor estiramiento (tramo / reposo) encontrado. */
  const restringir = (): number => {
    let peor = 0;
    for (let i = 0; i < n - 1; i++) {
      const p1 = puntos[i];
      const p2 = puntos[i + 1];
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const dist = Math.hypot(dx, dy) || 0.0001;
      if (longitudSegmento > 0) peor = Math.max(peor, dist / longitudSegmento);
      const dif = (dist - longitudSegmento) / dist / 2;
      const fijo1 = i === 0;
      const fijo2 = i + 1 === n - 1;
      if (!fijo1) { p1.x += dx * dif * (fijo2 ? 2 : 1); p1.y += dy * dif * (fijo2 ? 2 : 1); }
      if (!fijo2) { p2.x -= dx * dif * (fijo1 ? 2 : 1); p2.y -= dy * dif * (fijo1 ? 2 : 1); }
    }
    return peor;
  };
  for (let it = 0; it < opciones.iteraciones; it++) {
    restringir();
    if (n > 3) {
      atraer(puntos[n - 2], salida, opciones.salidaClavija * reparto * 4);
      atraer(puntos[1], entrada, opciones.entradaPasacables * reparto * 4);
    }
    if (n > 3 && opciones.flexion > 0) repartirCurvatura(puntos, opciones.flexion, longitudSegmento);
  }
  for (let i = 1; i < n - 1; i++) {
    const a = puntos[i - 1];
    const b = puntos[i + 1];
    atraer(puntos[i], { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, opciones.tension);
  }
  if (n > 3) {
    atraer(puntos[n - 2], salida, opciones.salidaClavija * 0.5);
    atraer(puntos[1], entrada, opciones.entradaPasacables * 0.5);
  }
  // Pasada final: la tensión, la salida y la entrada mueven puntos después de las restricciones;
  // se vuelven a aplicar hasta que ningún tramo se estire más de un 1 % (con tope).
  for (let it = 0; it < 200 && restringir() > 1.01; it++);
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

/**
 * Curva suave (Catmull-Rom) por los puntos. Con `vertical`, el primer y el último tramo
 * salen en vertical: hacia arriba del primer punto (pasacables) y desde abajo hacia el último (clavija).
 */
export function caminoSuave(puntos: Punto[], vertical = false): string {
  const n = puntos.length;
  if (n === 0) return "";
  const f = (v: number) => v.toFixed(1);
  if (n < 3) return caminoSvg(puntos);
  let d = `M ${f(puntos[0].x)} ${f(puntos[0].y)}`;
  for (let i = 0; i < n - 1; i++) {
    const p0 = puntos[i - 1] ?? puntos[i];
    const p1 = puntos[i];
    const p2 = puntos[i + 1];
    const p3 = puntos[i + 2] ?? p2;
    let c1x = p1.x + (p2.x - p0.x) / 6;
    let c1y = p1.y + (p2.y - p0.y) / 6;
    let c2x = p2.x - (p3.x - p1.x) / 6;
    let c2y = p2.y - (p3.y - p1.y) / 6;
    if (vertical) {
      const largo = Math.hypot(p2.x - p1.x, p2.y - p1.y) * 0.5;
      if (i === 0) { c1x = p1.x; c1y = p1.y - largo; }
      if (i === n - 2) { c2x = p2.x; c2y = p2.y + largo; }
    }
    d += `C ${f(c1x)} ${f(c1y)} ${f(c2x)} ${f(c2y)} ${f(p2.x)} ${f(p2.y)}`;
  }
  return d;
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
 * Pasa un evento de puntero a coordenadas del escenario de 1280×800. Se llama en cada evento con
 * las medidas de ese momento: vale tras un resize, con zoom del navegador y dentro de un contenedor
 * escalado con transform (getBoundingClientRect ya incluye esa escala). Respeta las franjas de
 * preserveAspectRatio "xMidYMid meet".
 */
export function punteroAEscenario(e: { clientX: number; clientY: number }, svg: SVGSVGElement): Punto {
  const r = svg.getBoundingClientRect();
  const k = Math.min(r.width / ANCHO_TABLERO, r.height / ALTO_TABLERO); // preserveAspectRatio "xMidYMid meet"
  const ox = r.left + (r.width - ANCHO_TABLERO * k) / 2;
  const oy = r.top + (r.height - ALTO_TABLERO * k) / 2;
  return { x: (e.clientX - ox) / k, y: (e.clientY - oy) / k };
}

export type { Linea };
