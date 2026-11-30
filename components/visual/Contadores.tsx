import { CONTADORES } from "./geometriaPuesto";

interface Props {
  /** Líneas con al menos un abonado. */
  parties: number;
  /** Abonados en todas las líneas. */
  abonados: number;
}

/** Textos de la cabecera, junto al reloj: «N parties activas» y «N abonados en línea». Solo aspecto. */
export default function Contadores({ parties, abonados }: Props) {
  return (
    <g aria-hidden="true" pointerEvents="none" textAnchor="end">
      <text x={CONTADORES.x} y={CONTADORES.yParties} dominantBaseline="text-before-edge" className="contador-parties">
        {parties === 1 ? "1 party activa" : `${parties} parties activas`}
      </text>
      <text x={CONTADORES.x} y={CONTADORES.yAbonados} dominantBaseline="text-before-edge" className="contador-abonados">
        {abonados === 1 ? "1 abonado en línea" : `${abonados} abonados en línea`}
      </text>
    </g>
  );
}
