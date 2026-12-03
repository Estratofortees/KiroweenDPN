import type { CSSProperties } from "react";

interface Props {
  /** "completa": portada (460×352, con el campo de nombre encima). "mini": repisa (230×75). */
  variante: "completa" | "mini";
  /** Número de abonado con dos cifras ("03"), o null mientras se asigna (deja el hueco). */
  numero: string | null;
  /** Solo en "mini": nombre del abonado, color CSS del cable y su nombre ("granate"). */
  nombre?: string;
  colorCable?: string;
  nombreColor?: string;
}

/**
 * Tarjeta de abonado en papel envejecido, compartida por la portada y la repisa. El papel (viñeta,
 * grano, manchas y esquinas gastadas) está en styles/tarjeta.css. En la portada el campo de nombre, la
 * fila de color y el botón son controles reales que se colocan encima, en coordenadas del escenario.
 */
/** «Nº 03»; mientras no hay número, el hueco de dos cifras para que nada se mueva. */
function textoNumero(numero: string | null): string {
  return `Nº ${numero ?? "\u2007\u2007"}`;
}

export default function TarjetaPapel({ variante, numero, nombre, colorCable, nombreColor }: Props) {
  if (variante === "mini") {
    return (
      <div className="tarjeta-papel tarjeta-papel--mini">
        <span className="papel-etiqueta">
          {"Abonado "}
          <span className="papel-numero">{textoNumero(numero)}</span>
        </span>
        <span className="papel-nombre-mini">{nombre}</span>
        <span className="papel-cable-mini">
          <span className="papel-muestra-mini" style={{ background: colorCable } as CSSProperties} aria-hidden="true" />
          {`Cable ${nombreColor}`}
        </span>
      </div>
    );
  }
  return (
    <div className="tarjeta-papel tarjeta-papel--completa">
      <span className="papel-agujero" aria-hidden="true" />
      <div className="papel-cabecera" aria-hidden="true">
        <span className="papel-etiqueta">Compañía de teléfonos</span>
        <span className="papel-numero papel-numero-grande">{textoNumero(numero)}</span>
      </div>
      <p className="papel-titulo" aria-hidden="true">
        Tarjeta de abonado
      </p>
      <p className="papel-etiqueta papel-etiqueta-campo" aria-hidden="true">
        Nombre del abonado
      </p>
      <span className="papel-linea-nombre" aria-hidden="true" />
      <p className="papel-pie">Sin registro: tu nombre solo dura esta sesión.</p>
    </div>
  );
}
