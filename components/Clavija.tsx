import type { Linea } from "@/lib/tipos";
import Lampara, { type EstadoLampara } from "./Lampara";

interface Props {
  linea: Linea;
  centro: { x: number; y: number };
  ocupacion: number;
  lampara: EstadoLampara;
  alActivar: (lineaId: string) => void; // Enter o clic: enchufar el cable propio
}

export default function Clavija({ linea, centro, ocupacion, lampara, alActivar }: Props) {
  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={`${linea.nombre}, ${ocupacion} ${ocupacion === 1 ? "abonado" : "abonados"}`}
      onKeyDown={(e) => e.key === "Enter" && alActivar(linea.id)}
      onDoubleClick={() => alActivar(linea.id)}
    >
      <Lampara estado={lampara} x={centro.x} y={centro.y - 34} />
      <circle cx={centro.x} cy={centro.y} r={14} fill="#000" stroke="var(--color-laton)" strokeWidth={3} />
      <text x={centro.x} y={centro.y + 36} textAnchor="middle" fill="var(--color-laton)" fontFamily="var(--fuente-placa)" fontSize={14}>
        {linea.nombre}
      </text>
    </g>
  );
}
