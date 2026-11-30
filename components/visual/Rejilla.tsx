import type { ReactNode } from "react";
import type { Linea, Punto } from "@/lib/tipos";
import PlacaLaton from "./PlacaLaton";
import { centroPuesto, PLACA_ANCHO_REJILLA, PUESTO } from "./geometriaPuesto";

interface Props {
  lineas: Linea[];
  /** Resto del puesto (lámpara, pilotos, clavija), dibujado antes que el cable. */
  puesto?: (linea: Linea, centro: Punto) => ReactNode;
  /** Se dibuja entre los puestos y las placas: aquí va el cable, por detrás de las placas. */
  children?: ReactNode;
}

/** Reparte las parties en 2 filas de 3 según `fila` y `columna`. Orden de capas: puestos, children, placas. */
export default function Rejilla({ lineas, puesto, children }: Props) {
  const puestos = lineas.map((l) => ({ linea: l, centro: centroPuesto(l.fila, l.columna) }));
  return (
    <g>
      {puestos.map(({ linea, centro }) => (
        <g key={linea.id}>{puesto?.(linea, centro)}</g>
      ))}
      {children}
      {/* El nombre ya está en el aria-label de cada clavija: las placas no se leen dos veces. */}
      <g aria-hidden="true" pointerEvents="none">
        {puestos.map(({ linea, centro }) => (
          <PlacaLaton key={linea.id} texto={linea.nombre} x={centro.x} y={centro.y + PUESTO.placa} ancho={PLACA_ANCHO_REJILLA} />
        ))}
      </g>
    </g>
  );
}
