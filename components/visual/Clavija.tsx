import { useId } from "react";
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

/** Toma de clavija de 40 px con moleteado y disco de número. Solo aspecto. */
export default function Clavija({ variante, x, y, numero, foco = false }: Props) {
  const uid = useId().replace(/:/g, "");
  const aro = `aro-${uid}`;
  const bisel = `bisel-${uid}`;
  const cara = `cara-${uid}`;
  const clavo = `clavo-${uid}`;
  const disco = `disco-${uid}`;
  const oclusion = `oclusion-${uid}`;
  const enchufada = variante === "enchufada";
  const conFoco = foco || variante === "foco";

  return (
    <g aria-hidden="true" transform={`translate(${x} ${y})`} data-variante={variante}>
      <defs>
        <linearGradient id={aro} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: "var(--laton-brillo)" }} />
          <stop offset="0.3" style={{ stopColor: "var(--laton-claro)" }} />
          <stop offset="0.65" style={{ stopColor: "var(--laton-base)" }} />
          <stop offset="1" style={{ stopColor: "var(--laton-borde)" }} />
        </linearGradient>
        <linearGradient id={bisel} x1="1" y1="1" x2="0" y2="0">
          <stop offset="0" style={{ stopColor: "var(--laton-claro)" }} />
          <stop offset="1" style={{ stopColor: "var(--laton-oscuro)" }} />
        </linearGradient>
        <linearGradient id={cara} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: "var(--laton-claro)" }} />
          <stop offset="1" style={{ stopColor: "var(--laton-base)" }} />
        </linearGradient>
        <radialGradient id={clavo} cx="35%" cy="30%" r="80%">
          <stop offset="0" style={{ stopColor: "var(--laton-brillo)" }} />
          <stop offset="0.55" style={{ stopColor: "var(--laton-claro)" }} />
          <stop offset="1" style={{ stopColor: "var(--laton-oscuro)" }} />
        </radialGradient>
        <radialGradient id={oclusion} cx="50%" cy="50%" r="50%">
          <stop offset="0.7" style={{ stopColor: "var(--fondo-escena)", stopOpacity: 0.6 }} />
          <stop offset="1" style={{ stopColor: "var(--fondo-escena)", stopOpacity: 0 }} />
        </radialGradient>
        <linearGradient id={disco} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: "var(--laton-brillo)" }} />
          <stop offset="0.21" style={{ stopColor: "var(--laton-claro)" }} />
          <stop offset="0.44" style={{ stopColor: "var(--laton-base)" }} />
          <stop offset="0.71" style={{ stopColor: "var(--laton-borde)" }} />
        </linearGradient>
      </defs>

      <g className={enchufada ? "clavija-rebote" : undefined}>
        <circle r={25} fill={`url(#${oclusion})`} />
        {/* Rebaje: hundido en el panel, sombra arriba-izquierda */}
        <circle r={22} fill="var(--fondo-escena)" />
        <circle r={21.2} fill="var(--madera-oscura)" />
        {/* Aro con moleteado */}
        <circle r={20} fill={`url(#${aro})`} stroke="var(--laton-borde)" strokeWidth={0.8} />
        <circle r={18.4} fill="none" stroke="var(--laton-oscuro)" strokeWidth={1.6} strokeDasharray="1.1 1.5" opacity={0.7} />
        <circle r={16.5} fill={`url(#${bisel})`} />
        <circle r={15} fill={`url(#${cara})`} />
        {/* Boca */}
        <circle r={11} fill="var(--luz-apagada)" stroke="var(--laton-borde)" strokeWidth={0.8} />
        {enchufada ? (
          // Clavija metida: el casquillo de latón llena la boca
          <>
            <circle r={9} fill={`url(#${clavo})`} stroke="var(--laton-borde)" strokeWidth={0.6} />
            <circle r={3} fill="var(--tinta-laton)" />
            <circle cx={-1} cy={-1} r={1} fill="var(--laton-brillo)" opacity={0.7} />
          </>
        ) : (
          <>
            <circle r={6} fill={`url(#${cara})`} stroke="var(--laton-borde)" strokeWidth={0.6} />
            <circle r={3} fill="var(--tinta)" />
          </>
        )}
        {/* Brillo del aro: luz arriba a la izquierda */}
        <path d="M -16 -9.25 A 18.5 18.5 0 0 1 -6.3 -17.4" fill="none" stroke="var(--laton-brillo)" strokeWidth={1.6} strokeLinecap="round" opacity={0.7} />
      </g>

      {/* Anillo de foco de teclado: latón claro, 3 px, separado 2 px del aro */}
      {conFoco && <circle r={20 + 2 + 1.5} fill="none" stroke="var(--foco-anillo)" strokeWidth={3} data-foco="true" />}

      {/* Disco de número, a la izquierda */}
      {numero !== undefined && (
        <g transform={`translate(${PUESTO.discoX} 0)`} style={{ filter: "var(--sombra-pieza-filtro)" }}>
          <circle r={10} fill={`url(#${disco})`} stroke="var(--laton-borde)" strokeWidth={0.6} />
          <text textAnchor="middle" dominantBaseline="central" y={0.5} fill="var(--tinta-laton)" style={{ fontFamily: "var(--fuente-tarjeta)", fontSize: "var(--texto-numero)", letterSpacing: "-0.3px" }}>
            {numero}
          </text>
        </g>
      )}
    </g>
  );
}
