import type { Abonado, EstadoTablero, LineaId, MensajeCentralita } from "./tipos";

// Lógica pura de la sala "centralita": codificar mensajes y aplicar eventos al estado.

const codificador = new TextEncoder();
const decodificador = new TextDecoder();

export function codificarMensaje(m: MensajeCentralita): Uint8Array<ArrayBuffer> {
  return codificador.encode(JSON.stringify(m));
}

export function decodificarMensaje(datos: Uint8Array): MensajeCentralita | null {
  try {
    const m = JSON.parse(decodificador.decode(datos)) as MensajeCentralita;
    return typeof m?.tipo === "string" ? m : null;
  } catch {
    return null;
  }
}

const COLOR_CABLE_POR_DEFECTO = "#c8a24a";

type DatosLinea = EstadoTablero["lineas"][LineaId];

function datosLinea(abonados: Abonado[]): DatosLinea {
  return { abonados, alguienHabla: abonados.some((a) => a.hablando) };
}

function buscarAbonado(estado: EstadoTablero, identity: string): Abonado | undefined {
  for (const l of Object.values(estado.lineas)) {
    const a = l.abonados.find((x) => x.identity === identity);
    if (a) return a;
  }
  return undefined;
}

function sinAbonado(estado: EstadoTablero, identity: string): EstadoTablero {
  const lineas: EstadoTablero["lineas"] = {};
  for (const [id, l] of Object.entries(estado.lineas)) {
    lineas[id] = datosLinea(l.abonados.filter((a) => a.identity !== identity));
  }
  return { lineas };
}

/** Aplica un mensaje al estado y devuelve un estado nuevo. Un abonado solo está en una línea. */
export function aplicarMensaje(
  estado: EstadoTablero,
  m: MensajeCentralita,
): EstadoTablero {
  switch (m.tipo) {
    case "enchufar": {
      const previo = buscarAbonado(estado, m.abonado);
      const abonado: Abonado = {
        identity: m.abonado,
        nombre: previo?.nombre ?? m.abonado,
        colorCable: previo?.colorCable ?? COLOR_CABLE_POR_DEFECTO,
        lineaActual: m.linea,
        hablando: false,
        silenciado: previo?.silenciado ?? false,
      };
      const base = sinAbonado(estado, m.abonado);
      const l = base.lineas[m.linea] ?? datosLinea([]);
      return {
        lineas: { ...base.lineas, [m.linea]: datosLinea([...l.abonados, abonado]) },
      };
    }
    case "desenchufar":
      return sinAbonado(estado, m.abonado);
    case "hablando": {
      const l = estado.lineas[m.linea];
      if (!l) return estado;
      const abonados = l.abonados.map((a) =>
        a.identity === m.abonado ? { ...a, hablando: m.hablando } : a,
      );
      return { lineas: { ...estado.lineas, [m.linea]: datosLinea(abonados) } };
    }
    case "estado":
      return m.tablero;
    case "nueva_linea":
      return estado;
  }
}
