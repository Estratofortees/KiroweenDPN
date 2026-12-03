import type { ReactNode } from "react";
import type { Linea, Punto } from "@/lib/tipos";
import { centroPuesto, PUESTO } from "./geometriaPuesto";
interface Props {
  lineas: Linea[];
  /** Resto del puesto (lámpara, pilotos, clavija), dibujado antes que el cable. */
  puesto?: (linea: Linea, centro: Punto) => ReactNode;
  /** Se dibuja entre los puestos y las placas: aquí va el cable, por detrás de las placas. */
  children?: ReactNode;
}
const TEXTO_PX = 15; // igual que --texto-placa; sirve solo para estimar el ancho del texto
const ANCHO_EM = 0.5; // ancho medio de un carácter de Playfair Display Bold, en em
const FACTOR_MIN = 0.7;
const ANCHO_UTIL_PLACA = 124; // los 156 px de la placa menos los tornillos
/** Reduce el texto para que quepa en `anchoUtil`. Si aun así no cabe, devuelve `comprimir` con el ancho a forzar. */
export function ajusteTexto(texto: string, anchoUtil: number): { factor: number; comprimir?: number } {
  const natural = Math.max(texto.length, 1) * ANCHO_EM * TEXTO_PX;
  const factor = Math.max(FACTOR_MIN, Math.min(1, anchoUtil / natural));
  return natural * factor > anchoUtil ? { factor, comprimir: anchoUtil } : { factor };
}
/** Placa vacía de 180×58 (la placa mide 156×34 en (12, 12)) con el nombre encima. */
function Placa({ texto, x, y }: { texto: string; x: number; y: number }) {
  const { factor, comprimir } = ajusteTexto(texto, ANCHO_UTIL_PLACA);
  return (
    <g>
      <image href="/figma/placa/vacia.webp" x={x - 90} y={y - 29} width={180} height={58} />
      <text
        x={x}
        y={y}
        textAnchor="middle"
        dominantBaseline="central"
        textLength={comprimir}
        lengthAdjust="spacingAndGlyphs"
        fill="var(--tinta-laton)"
        style={{
          fontFamily: "var(--fuente-titulo)",
          fontWeight: 700,
          fontSize: `calc(var(--texto-placa) * ${factor})`,
          textShadow: "0 1px 0 rgba(255, 242, 200, 0.55)",
        }}
      >
        {texto}
      </text>
    </g>
  );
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
          <Placa key={linea.id} texto={linea.nombre} x={centro.x} y={centro.y + PUESTO.placa} />
        ))}
      </g>
    </g>
  );
}
