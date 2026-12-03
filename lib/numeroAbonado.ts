import type { Almacen } from "./primerEnchufe";
// Número de abonado («Nº 07»): rango según conectados, elección entre los libres y colisiones.
// Lógica pura: el azar y el almacén se inyectan para probarla sin navegador.

/** Número de un abonado y cuándo lo recibió (ms). `desde` decide quién entró antes si dos coinciden. */
export interface NumeroAbonado {
  numero: number;
  desde: number;
}

/** Números de los demás abonados que se ven en la presencia, por identity. */
export type MapaNumeros = Record<string, NumeroAbonado>;

export const NUMERO_MAX = 9999;

/**
 * Tope del rango: empieza en 10 y sube 10 cada vez que solo quedan 4 libres.
 * tope = 10 × (floor((conectados + 4) / 10) + 1): con 0-5 conectados 1-10, con 6-15 1-20, con 16-25 1-30…
 */
export function topeRango(conectados: number): number {
  const n = Math.max(0, Math.floor(conectados) || 0);
  return Math.min(NUMERO_MAX, 10 * (Math.floor((n + 4) / 10) + 1));
}

/**
 * Número aleatorio entre los libres de 1..topeRango(conectados). `conectados` es, por defecto, el número
 * de ocupados distintos. Si el rango estuviera lleno (ocupados fuera de rango o repetidos), sigue subiendo.
 */
export function elegirNumero(
  ocupados: Iterable<number>,
  conectados?: number,
  aleatorio: () => number = Math.random,
): number {
  const usados = new Set(ocupados);
  let tope = topeRango(conectados ?? usados.size);
  let libres: number[] = [];
  while (tope <= NUMERO_MAX) {
    libres = [];
    for (let i = 1; i <= tope; i++) if (!usados.has(i)) libres.push(i);
    if (libres.length > 0) break;
    tope += 10;
  }
  if (libres.length === 0) return NUMERO_MAX;
  const i = Math.min(libres.length - 1, Math.floor(Math.max(0, aleatorio()) * libres.length));
  return libres[i];
}

/** true si `a` entró antes que `b`: menor `desde` y, si empatan, menor identity. */
export function entroAntes(a: NumeroAbonado & { identity: string }, b: NumeroAbonado & { identity: string }): boolean {
  return a.desde !== b.desde ? a.desde < b.desde : a.identity < b.identity;
}

/**
 * Comprueba mi número contra los de los demás. Si otro que entró antes tiene el mismo, devuelvo uno libre
 * nuevo (con el mismo `desde`); si no, me quedo con el mío. `otros` no debe incluirme (se ignora si está).
 */
export function resolverNumero(
  yo: NumeroAbonado & { identity: string },
  otros: MapaNumeros,
  aleatorio: () => number = Math.random,
): NumeroAbonado {
  const ajenos = Object.entries(otros).filter(([id]) => id !== yo.identity);
  const choca = ajenos.some(([identity, o]) => o.numero === yo.numero && entroAntes({ ...o, identity }, yo));
  if (!choca) return { numero: yo.numero, desde: yo.desde };
  return { numero: elegirNumero(ajenos.map(([, o]) => o.numero), ajenos.length, aleatorio), desde: yo.desde };
}

/** Dos cifras como mínimo: 3 → "03", 17 → "17". */
export function formatearNumero(n: number): string {
  return String(n).padStart(2, "0");
}

function entero(valor: unknown, min: number, max: number): number | null {
  const n = typeof valor === "number" ? valor : typeof valor === "string" && /^\d+$/.test(valor) ? Number(valor) : NaN;
  return Number.isSafeInteger(n) && n >= min && n <= max ? n : null;
}

/** Valida un número y su `desde`, vengan como número o como texto. null si no valen. */
export function leerNumero(numero: unknown, desde: unknown): NumeroAbonado | null {
  const n = entero(numero, 1, NUMERO_MAX);
  const d = entero(desde, 0, Number.MAX_SAFE_INTEGER);
  return n !== null && d !== null ? { numero: n, desde: d } : null;
}

/** Atributos de participante de LiveKit (texto) → número. */
export function numeroDeAtributos(attrs: Record<string, string> | undefined): NumeroAbonado | null {
  return leerNumero(attrs?.numero, attrs?.numeroDesde);
}

/** Valida el mapa de números que llega de /api/tablero (identity → { numero, desde }). */
export function limpiarNumeros(crudo: unknown): MapaNumeros {
  const r: MapaNumeros = {};
  if (typeof crudo !== "object" || crudo === null) return r;
  for (const [id, v] of Object.entries(crudo as Record<string, { numero?: unknown; desde?: unknown } | null>)) {
    const n = leerNumero(v?.numero, v?.desde);
    if (n) r[id] = n;
  }
  return r;
}

export const CLAVE_NUMERO = "numeroAbonado";

/** El número guardado en esta sesión, o null si no hay o no se puede leer. */
export function leerNumeroGuardado(almacen: Almacen | null): NumeroAbonado | null {
  try {
    const crudo = almacen?.getItem(CLAVE_NUMERO);
    if (!crudo) return null;
    const v = JSON.parse(crudo) as { numero?: unknown; desde?: unknown } | null;
    return leerNumero(v?.numero, v?.desde);
  } catch {
    return null;
  }
}

/** Guarda el número para toda la sesión. Si no se puede, no pasa nada: se elegirá otro al recargar. */
export function guardarNumero(almacen: Almacen | null, n: NumeroAbonado): void {
  try {
    almacen?.setItem(CLAVE_NUMERO, JSON.stringify(n));
  } catch {
    /* sin almacenamiento */
  }
}

/** Fila de la ventana de abonados de una línea. `numero` es null si aún no se conoce. */
export interface FilaFicha {
  identity: string;
  nombre: string;
  numero: number | null;
  propia: boolean;
}

/**
 * Abonados de una línea para la ventana de la lámpara, ordenados por número (los que no lo tienen, al
 * final, por nombre). Mi número sale de `miNumero`, que manda sobre el que traiga la presencia.
 */
export function filasFicha(
  abonados: readonly { identity: string; nombre: string }[],
  numeros: MapaNumeros,
  yo: { identity: string; numero: number | null },
): FilaFicha[] {
  return abonados
    .map((a) => {
      const propia = a.identity === yo.identity;
      return { identity: a.identity, nombre: a.nombre, propia, numero: propia ? yo.numero : numeros[a.identity]?.numero ?? null };
    })
    .sort((a, b) => {
      if (a.numero !== b.numero) return a.numero === null ? 1 : b.numero === null ? -1 : a.numero - b.numero;
      return a.nombre.localeCompare(b.nombre, "es");
    });
}
