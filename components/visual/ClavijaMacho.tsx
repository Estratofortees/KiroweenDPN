import { useId } from "react";

interface Props {
  /** Punta de la clavija: donde encaja en la toma o donde asoma del pasacables. */
  x: number;
  y: number;
  /** De pie en el pasacables, con halo de ayuda. */
  enReposo?: boolean;
  /** Se está arrastrando: sombra más separada. */
  arrastrando?: boolean;
}

/**
 * Clavija macho del cable propio: vástago de latón, anillo negro, muelle y empuñadura.
 * En reposo está de pie sobre el pasacables con un halo suave. Solo aspecto.
 */
export default function ClavijaMacho({ x, y, enReposo = false, arrastrando = false }: Props) {
  const uid = useId().replace(/:/g, "");
  const laton = `macho-laton-${uid}`;
  const halo = `macho-halo-${uid}`;
  const sombra = arrastrando ? "translate(6 12)" : "translate(2 4)";

  return (
    <g aria-hidden="true" transform={`translate(${x} ${y})`} pointerEvents="none">
      <defs>
        <linearGradient id={laton} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" style={{ stopColor: "var(--laton-brillo)" }} />
          <stop offset="0.45" style={{ stopColor: "var(--laton-claro)" }} />
          <stop offset="1" style={{ stopColor: "var(--laton-oscuro)" }} />
        </linearGradient>
        <radialGradient id={halo} cx="50%" cy="50%" r="50%">
          <stop offset="0.3" style={{ stopColor: "var(--luz-halo)" }} />
          <stop offset="1" style={{ stopColor: "var(--luz-ambar)", stopOpacity: 0 }} />
        </radialGradient>
      </defs>
      {enReposo ? (
        <>
          <ellipse cx={0} cy={-26} rx={28} ry={44} fill={`url(#${halo})`} opacity={0.45} />
          {/* De pie: punta arriba, empuñadura abajo entrando en el pasacables */}
          <rect x={-2.5} y={-58} width={5} height={14} rx={2.5} fill={`url(#${laton})`} stroke="var(--laton-borde)" strokeWidth={0.6} />
          <rect x={-5} y={-45} width={10} height={4} fill="var(--tinta)" />
          <rect x={-6} y={-41} width={12} height={30} rx={3} fill={`url(#${laton})`} stroke="var(--laton-borde)" strokeWidth={0.8} />
          <path d="M -6 -34 H 6 M -6 -28 H 6 M -6 -22 H 6 M -6 -16 H 6" stroke="var(--laton-oscuro)" strokeWidth={1} opacity={0.7} />
          <path d="M -4 -11 L 4 -7 L -4 -3 L 4 1" fill="none" stroke="var(--laton-oscuro)" strokeWidth={1.4} strokeLinejoin="round" />
        </>
      ) : (
        <>
          {/* Visto de frente: casquillo redondo con anillo negro */}
          <circle r={11} fill="var(--tinta)" opacity={0.45} transform={sombra} />
          <circle r={11} fill="var(--tinta)" />
          <circle r={8.5} fill={`url(#${laton})`} stroke="var(--laton-borde)" strokeWidth={0.6} />
          <circle r={2.6} fill="var(--tinta-laton)" />
          <circle cx={-2.5} cy={-3} r={1.6} fill="var(--laton-brillo)" opacity={0.7} />
        </>
      )}
    </g>
  );
}
