import type { EstadoTablero, MensajeCentralita } from "./tipos";

// Lógica pura de la sala "centralita": codificar mensajes y aplicar eventos al estado.

const codificador = new TextEncoder();
const decodificador = new TextDecoder();

export function codificarMensaje(m: MensajeCentralita): Uint8Array {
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

function sinAbonado(estado: EstadoTablero, abonado: string): EstadoTablero {
  const copia: EstadoTablero = {};
  for (const [id, l] of Object.entries(estado)) {
    copia[id] = {
      abonados: l.abonados.filter((a) => a !== abonado),
      hablando: l.hablando.filter((a) => a !== abonado),
    };
  }
  return copia;
}

/** Aplica un mensaje al estado y devuelve un estado nuevo. Un abonado solo está en una línea. */
export function aplicarMensaje(
  estado: EstadoTablero,
  m: MensajeCentralita,
): EstadoTablero {
  switch (m.tipo) {
    case "enchufar": {
      const base = sinAbonado(estado, m.abonado);
      const l = base[m.linea] ?? { abonados: [], hablando: [] };
      return { ...base, [m.linea]: { ...l, abonados: [...l.abonados, m.abonado] } };
    }
    case "desenchufar":
      return sinAbonado(estado, m.abonado);
    case "hablando": {
      const l = estado[m.linea];
      if (!l) return estado;
      const hablando = m.valor
        ? Array.from(new Set([...l.hablando, m.abonado]))
        : l.hablando.filter((a) => a !== m.abonado);
      return { ...estado, [m.linea]: { ...l, hablando } };
    }
    case "estado":
      return m.estado;
    case "nueva_linea":
      return estado;
  }
}
