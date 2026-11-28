import { useId } from "react";
import type { EstadoLampara } from "../Lampara";

interface Props {
  estado: EstadoLampara;
  /** Centro de la lámpara. */
  x: number;
  y: number;
}

/**
 * Lámpara de cristal de 32 px. Los tres estados se distinguen sin color:
 * - apagada: cristal oscuro, sin brillo ni halo.
 * - encendida: brillo interior y un resplandor corto.
 * - hablando: además un anillo exterior fijo, un filamento visible y un halo que parpadea.
 *   Con prefers-reduced-motion el halo queda fijo y el anillo sigue ahí (ver animaciones.css).
 */
export default function Lampara({ estado, x, y }: Props) {
  const uid = useId().replace(/:/g, "");
  const bisel = `bisel-${uid}`;
  const cristal = `cristal-${uid}`;
  const halo = `halo-${uid}`;
  const encendida = estado !== "apagada";
  const hablando = estado === "hablando";

  return (
    <g aria-hidden="true" transform={`translate(${x} ${y})`} data-estado={estado}>
      <defs>
        <linearGradient id={bisel} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: "var(--laton-brillo)" }} />
          <stop offset="0.45" style={{ stopColor: "var(--laton-base)" }} />
          <stop offset="1" style={{ stopColor: "var(--laton-oscuro)" }} />
        </linearGradient>
        <radialGradient id={cristal} cx="40%" cy="35%" r="70%">
          <stop offset="0" style={{ stopColor: "var(--luz-ambar-nucleo)" }} />
          <stop offset="0.5" style={{ stopColor: "var(--luz-ambar)" }} />
          <stop offset="1" style={{ stopColor: "var(--laton-base)" }} />
        </radialGradient>
        <radialGradient id={halo} cx="50%" cy="50%" r="50%">
          <stop offset="0.4" style={{ stopColor: "var(--luz-halo)" }} />
          <stop offset="1" style={{ stopColor: "var(--luz-ambar)", stopOpacity: 0 }} />
        </radialGradient>
      </defs>

      {/* Halo de fondo: un resplandor corto si hay gente, más amplio y parpadeante si hablan */}
      {encendida && !hablando && <circle r={20} fill={`url(#${halo})`} opacity={0.6} />}
      {hablando && (
        <g className="lampara-halo">
          <circle r={29} fill={`url(#${halo})`} />
        </g>
      )}

      {/* Bisel de latón con moleteado */}
      <circle r={16} fill={`url(#${bisel})`} stroke="var(--laton-borde)" strokeWidth={0.8} />
      <circle r={14.4} fill="none" stroke="var(--laton-oscuro)" strokeWidth={1.4} strokeDasharray="1 1.4" opacity={0.6} />
      {/* Asiento del cristal */}
      <circle r={12.5} fill="var(--tinta-laton)" />

      {/* Cúpula de cristal */}
      <circle r={11} fill={encendida ? `url(#${cristal})` : "var(--luz-apagada)"} />
      {hablando && (
        <path d="M -5 3 L -2.5 -3.5 L 0 3 L 2.5 -3.5 L 5 3" fill="none" stroke="var(--laton-oscuro)" strokeWidth={1.1} strokeLinejoin="round" strokeLinecap="round" />
      )}
      {/* Reflejo del cristal: más débil si está apagada */}
      <ellipse cx={-4} cy={-5} rx={4} ry={2.2} transform="rotate(-35 -4 -5)" fill="var(--laton-brillo)" opacity={encendida ? 0.6 : 0.16} />

      {/* Anillo exterior: fijo, solo en "hablando" */}
      {hablando && <circle r={21.5} fill="none" stroke="var(--luz-ambar)" strokeWidth={2} />}
    </g>
  );
}
