import { useId } from "react";

interface Props {
  x: number;
  y: number;
  radio?: number;
  /** Giro de la ranura, en grados. */
  giro?: number;
}

/** Tornillo de latón con ranura. Pieza decorativa. */
export default function Tornillo({ x, y, radio = 6, giro = 0 }: Props) {
  const id = `tornillo-${useId().replace(/:/g, "")}`;
  const mitad = radio * 0.6;
  return (
    <g aria-hidden="true" transform={`translate(${x} ${y})`}>
      <defs>
        <radialGradient id={id} cx="35%" cy="30%" r="80%">
          <stop offset="0" style={{ stopColor: "var(--laton-brillo)" }} />
          <stop offset="0.5" style={{ stopColor: "var(--laton-base)" }} />
          <stop offset="1" style={{ stopColor: "var(--laton-oscuro)" }} />
        </radialGradient>
      </defs>
      <circle r={radio} fill={`url(#${id})`} stroke="var(--laton-borde)" strokeWidth={0.7} />
      <g transform={`rotate(${giro})`}>
        <line x1={-mitad} y1={0} x2={mitad} y2={0} stroke="var(--tinta-laton)" strokeWidth={radio * 0.22} strokeLinecap="round" />
        <line x1={-mitad} y1={radio * 0.2} x2={mitad} y2={radio * 0.2} stroke="var(--laton-brillo)" strokeWidth={radio * 0.12} opacity={0.5} strokeLinecap="round" />
      </g>
    </g>
  );
}
