import type { Punto } from "@/lib/tipos";
import { PUESTO } from "./geometriaPuesto";

interface Props {
  /** Centro de la clavija del puesto. */
  centro: Punto;
  ocupacion: number;
  /** Alguien habla en la línea: el texto va en ámbar. */
  hablando?: boolean;
}

export function textoOcupacion(n: number): string {
  if (n <= 0) return "Vacía";
  return n === 1 ? "1 abonado" : `${n} abonados`;
}

/** «Vacía», «1 abonado» o «N abonados», bajo la placa. Solo aspecto: el dato ya está en el aria-label de la clavija. */
export default function Ocupacion({ centro, ocupacion, hablando = false }: Props) {
  return (
    <text
      x={centro.x}
      y={centro.y + PUESTO.ocupacion}
      textAnchor="middle"
      dominantBaseline="text-before-edge"
      className="ocupacion"
      data-hablando={hablando || undefined}
      aria-hidden="true"
      pointerEvents="none"
    >
      {textoOcupacion(ocupacion)}
    </text>
  );
}
