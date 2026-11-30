import PlacaLaton from "./PlacaLaton";
import { CABECERA } from "./geometriaPuesto";

/** Placa "CENTRALITA" con "Madrid · 1929" debajo. Sin contadores: el estado se lee en el tablero. */
export default function Cabecera() {
  return (
    <g>
      <PlacaLaton texto="CENTRALITA" x={CABECERA.x} y={CABECERA.y} ancho={CABECERA.ancho} alto={CABECERA.alto} />
      <text
        x={CABECERA.x}
        y={CABECERA.y + CABECERA.alto / 2 + 20}
        textAnchor="middle"
        fill="var(--texto-suave)"
        style={{ fontFamily: "var(--fuente-titulo)", fontStyle: "italic", fontSize: "var(--texto-cursiva)", letterSpacing: "0.2em" }}
      >
        MADRID · 1929
      </text>
    </g>
  );
}
