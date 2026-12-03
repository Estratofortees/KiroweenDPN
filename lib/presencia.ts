import type { Abonado, EstadoTablero, Linea, LineaId } from "./tipos";

// Presencia pura: completar nombre y color, reconciliar con /api/tablero y decidir quién sobra.
// Sin React, sin DOM y sin red.

/** Nombre y color de cada participante de la sala centralita, por identity. */
export type Directorio = Record<string, { nombre: string; colorCable: string }>;

type DatosLinea = EstadoTablero["lineas"][LineaId];

function datosLinea(abonados: Abonado[]): DatosLinea {
  return { abonados, alguienHabla: abonados.some((a) => a.hablando) };
}

export function estadoVacio(lineas: Linea[]): EstadoTablero {
  return { lineas: Object.fromEntries(lineas.map((l) => [l.id, datosLinea([])])) };
}

/** Un color es "por defecto" si está vacío o no viene de la paleta (aplicarMensaje pone uno neutro). */
function colorSinDefinir(color: string, paleta: readonly string[]): boolean {
  return !color || !paleta.some((c) => c.toLowerCase() === color.toLowerCase());
}

/** Rellena nombre y color desde el directorio cuando el abonado los tiene por defecto o vacíos. */
export function completarAbonados(estado: EstadoTablero, dir: Directorio, paleta: readonly string[]): EstadoTablero {
  let cambiado = false;
  const lineas: EstadoTablero["lineas"] = {};
  for (const [id, l] of Object.entries(estado.lineas)) {
    const abonados = l.abonados.map((a) => {
      const d = dir[a.identity];
      if (!d) return a;
      const nombre = !a.nombre || a.nombre === a.identity ? d.nombre || a.nombre : a.nombre;
      const colorCable = colorSinDefinir(a.colorCable, paleta) && d.colorCable ? d.colorCable : a.colorCable;
      if (nombre === a.nombre && colorCable === a.colorCable) return a;
      cambiado = true;
      return { ...a, nombre, colorCable };
    });
    lineas[id] = abonados === l.abonados ? l : datosLinea(abonados);
  }
  return cambiado ? { lineas } : estado;
}

/** Quita a un abonado de todas las líneas (salida de la sala centralita). */
export function quitarAbonado(estado: EstadoTablero, identity: string): EstadoTablero {
  if (!Object.values(estado.lineas).some((l) => l.abonados.some((a) => a.identity === identity))) return estado;
  const lineas: EstadoTablero["lineas"] = {};
  for (const [id, l] of Object.entries(estado.lineas)) {
    lineas[id] = datosLinea(l.abonados.filter((a) => a.identity !== identity));
  }
  return { lineas };
}

/** Marca quién habla en una línea a partir de la lista de hablantes de esa sala. */
export function marcarHablantes(estado: EstadoTablero, linea: LineaId, hablantes: string[]): EstadoTablero {
  const l = estado.lineas[linea];
  if (!l) return estado;
  const set = new Set(hablantes);
  if (l.abonados.every((a) => a.hablando === set.has(a.identity))) return estado;
  const abonados = l.abonados.map((a) => ({ ...a, hablando: set.has(a.identity) }));
  return { lineas: { ...estado.lineas, [linea]: datosLinea(abonados) } };
}

export interface EntradaReconciliar {
  local: EstadoTablero;
  instantanea: EstadoTablero; // de /api/tablero
  yo: { identity: string; linea: LineaId | null; nombre: string; colorCable: string };
  recientes: Record<string, number>; // identity → ms del último mensaje aplicado
  ahora: number;
  graciaMs: number; // 4000
}

/**
 * Une el estado local con la instantánea de /api/tablero.
 * - Mi línea la decide la sesión de voz, no la instantánea (que puede ir retrasada).
 * - Los demás: manda la instantánea, salvo quien ha enviado un mensaje hace menos de `graciaMs`.
 * - Quién habla: en mi línea, el estado local (ActiveSpeakersChanged, en tiempo real);
 *   en las demás, la instantánea (atributo "hablando" de cada participante).
 */
export function reconciliar({ local, instantanea, yo, recientes, ahora, graciaMs }: EntradaReconciliar): EstadoTablero {
  const reciente = (id: string) => ahora - (recientes[id] ?? -Infinity) < graciaMs;
  const lineas: EstadoTablero["lineas"] = {};
  // Durante un cambio de línea la instantánea puede traer a alguien en dos salas: se queda en la primera.
  const vistos = new Set<string>();
  // Los recientes que se conservan del estado local no deben duplicarse desde la instantánea.
  for (const l of Object.values(local.lineas)) {
    for (const a of l.abonados) if (a.identity !== yo.identity && reciente(a.identity)) vistos.add(a.identity);
  }

  for (const id of Object.keys(local.lineas)) {
    const loc = local.lineas[id]?.abonados ?? [];
    const ins = instantanea.lineas[id]?.abonados ?? [];
    const resultado: Abonado[] = [];

    // 1. Los recientes conservan su sitio local (en el orden en que llegaron).
    for (const a of loc) if (a.identity !== yo.identity && reciente(a.identity)) resultado.push(a);
    // 2. Los demás: manda la instantánea.
    for (const a of ins) {
      if (a.identity === yo.identity || reciente(a.identity) || vistos.has(a.identity)) continue;
      vistos.add(a.identity);
      const previo = loc.find((x) => x.identity === a.identity);
      resultado.push({
        ...a,
        colorCable: a.colorCable || previo?.colorCable || "",
        hablando: id === yo.linea ? previo?.hablando ?? false : a.hablando,
      });
    }
    // 3. Yo, donde diga la sesión.
    if (yo.linea === id) {
      const previo = loc.find((x) => x.identity === yo.identity);
      resultado.push(
        previo ?? {
          identity: yo.identity,
          nombre: yo.nombre,
          colorCable: yo.colorCable,
          lineaActual: id,
          hablando: false,
          silenciado: false,
        },
      );
    }
    lineas[id] = datosLinea(resultado);
  }
  return { lineas };
}

/** Tras conectar: true si `yo` no está entre los `capacidad` primeros por joinedAt (y luego identity). */
export function debeCeder(
  participantes: { identity: string; joinedAt: number }[],
  yo: string,
  capacidad: number,
): boolean {
  const orden = [...participantes].sort((a, b) => a.joinedAt - b.joinedAt || a.identity.localeCompare(b.identity));
  const i = orden.findIndex((p) => p.identity === yo);
  return i >= capacidad;
}

/** Compara dos estados por contenido, para no repintar React si nada ha cambiado. */
export function mismoEstado(a: EstadoTablero, b: EstadoTablero): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}
