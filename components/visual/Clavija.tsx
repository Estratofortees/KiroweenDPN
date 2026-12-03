import { PUESTO } from "./geometriaPuesto";

export type VarianteClavija = "normal" | "foco" | "enchufada";

interface Props {
  variante: VarianteClavija;
  /** Centro de la clavija. */
  x: number;
  y: number;
  /** Número de línea para el disco de latón de la izquierda (por ejemplo "01"). */
  numero?: string;
  /** Dibuja el anillo de foco además de la variante (una clavija enchufada también puede tener foco). */
  foco?: boolean;
}

const TAMANO = 80; // la clavija mide 40 px; la imagen deja margen para la sombra
/** Toma de clavija de 40 px (PNG por variante) y disco de número en código. Solo aspecto. */
export default function Clavija({ variante, x, y, numero, foco = false }: Props) {
  const enchufada = variante === "enchufada";
  return (
    <g aria-hidden="true" transform={`translate(${x} ${y})`} data-variante={variante}>
      <g className={enchufada ? "clavija-rebote" : undefined}>
        <image href={`/figma/clavija/${variante}.webp`} x={-TAMANO / 2} y={-TAMANO / 2} width={TAMANO} height={TAMANO} pointerEvents="none" />
      </g>
      {/* Una clavija enchufada no tiene imagen de foco: el anillo de latón se dibuja en código. */}
      {enchufada && foco && <circle r={20 + 2 + 1.5} fill="none" stroke="var(--foco-anillo)" strokeWidth={3} data-foco="true" />}
      {/* Disco de número, a la izquierda */}
      {numero !== undefined && (
        <g transform={`translate(${PUESTO.discoX} 0)`}>
          <circle r={10} fill="var(--laton-claro)" stroke="var(--laton-borde)" strokeWidth={0.6} />
          <text textAnchor="middle" dominantBaseline="central" y={0.5} fill="var(--tinta-laton)" style={{ fontFamily: "var(--fuente-tarjeta)", fontSize: "var(--texto-numero)", letterSpacing: "-0.3px" }}>
            {numero}
          </text>
        </g>
      )}
    </g>
  );
}
