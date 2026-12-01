import type { Punto } from "./tipos";

// Vuelta de la clavija a la repisa con un muelle amortiguado. Lógica pura, sin React ni DOM.

/** Rigidez del muelle (stiffness), en 1/s². Más alto = vuelve antes. */
export const MUELLE_RIGIDEZ = 170;
/** Amortiguación (damping), en 1/s. Con 21,5 y rigidez 170 el factor es ≈ 0,82: un rebote de ~1 % de la distancia. */
export const MUELLE_AMORTIGUACION = 21.5;
/** Duración máxima de la vuelta. Pasado este tiempo la clavija se coloca en su sitio (queda < 1 px). */
export const MUELLE_DURACION_MAX_MS = 650;
/** Con prefers-reduced-motion: transición corta sin rebote. */
export const VUELTA_REDUCIDA_MS = 150;
/** Subpaso máximo de integración: el resultado no depende de los FPS. */
export const MUELLE_SUBPASO_MS = 1;
/** Por debajo de esta distancia y velocidad la vuelta se da por terminada. */
export const MUELLE_REPOSO_PX = 0.3;
export const MUELLE_REPOSO_PX_S = 8;
/** Holgura extra del cordón mientras se recoge (0.03 = 3 % más de cordón) y velocidad a la que se alcanza. */
export const HOLGURA_EXTRA_MAX = 0.03;
export const VELOCIDAD_HOLGURA_PX_S = 1500;

export interface Vuelta {
  desde: Punto;
  hacia: Punto;
  pos: Punto;
  /** px/s */
  vel: Punto;
  ms: number;
  reducido: boolean;
}

export function crearVuelta(desde: Punto, hacia: Punto, reducido: boolean): Vuelta {
  return { desde: { ...desde }, hacia: { ...hacia }, pos: { ...desde }, vel: { x: 0, y: 0 }, ms: 0, reducido };
}

const salidaCubica = (t: number) => 1 - (1 - t) ** 3;

/** Avanza la vuelta `dtMs` milisegundos (modifica `v`). Devuelve true cuando ha terminado: entonces `pos` es exactamente `hacia`. */
export function avanzarVuelta(v: Vuelta, dtMs: number): boolean {
  const dt = Math.max(0, dtMs);
  v.ms += dt;
  if (v.reducido) {
    const t = Math.min(1, v.ms / VUELTA_REDUCIDA_MS);
    const e = salidaCubica(t);
    const antes = v.pos;
    v.pos = { x: v.desde.x + (v.hacia.x - v.desde.x) * e, y: v.desde.y + (v.hacia.y - v.desde.y) * e };
    const s = dt / 1000 || 1;
    v.vel = { x: (v.pos.x - antes.x) / s, y: (v.pos.y - antes.y) / s };
    return t >= 1 ? terminar(v) : false;
  }
  const pasos = Math.max(1, Math.ceil(dt / MUELLE_SUBPASO_MS));
  const h = dt / 1000 / pasos;
  for (let i = 0; i < pasos; i++) {
    // Euler semiimplícito: estable con subpasos cortos.
    const ax = -MUELLE_RIGIDEZ * (v.pos.x - v.hacia.x) - MUELLE_AMORTIGUACION * v.vel.x;
    const ay = -MUELLE_RIGIDEZ * (v.pos.y - v.hacia.y) - MUELLE_AMORTIGUACION * v.vel.y;
    v.vel = { x: v.vel.x + ax * h, y: v.vel.y + ay * h };
    v.pos = { x: v.pos.x + v.vel.x * h, y: v.pos.y + v.vel.y * h };
  }
  const lejos = Math.hypot(v.pos.x - v.hacia.x, v.pos.y - v.hacia.y);
  const rapido = Math.hypot(v.vel.x, v.vel.y);
  if (v.ms >= MUELLE_DURACION_MAX_MS || (lejos < MUELLE_REPOSO_PX && rapido < MUELLE_REPOSO_PX_S)) return terminar(v);
  return false;
}

function terminar(v: Vuelta): true {
  v.pos = { ...v.hacia };
  v.vel = { x: 0, y: 0 };
  return true;
}

/** Holgura que se suma a la del cordón según la velocidad de la clavija: más comba al recogerse, nada al parar. */
export function holguraExtra(vel: Punto): number {
  return HOLGURA_EXTRA_MAX * Math.min(1, Math.hypot(vel.x, vel.y) / VELOCIDAD_HOLGURA_PX_S);
}
