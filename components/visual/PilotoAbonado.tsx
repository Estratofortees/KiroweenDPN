import { useId } from "react";

interface Props {
  /** Abonados conectados: pilotos encendidos. */
  cantidad: number;
  /** Total de pilotos dibujados. */
  maximo?: number;
  /** Centro de la fila. */
  x: number;
  y: number;
}

const PASO = 11; // separación entre centros: 4 pilotos ocupan 39 px, como en Figma
const RADIO = 3;

/**
 * Fila de pilotos bajo la lámpara, uno por abonado. Encendido = disco relleno con brillo;
 * libre = solo contorno. El cambio es una transición de opacidad (sin transición con movimiento reducido).
 */
export default function PilotoAbonado({ cantidad, maximo = 4, x, y }: Props) {
  const id = `piloto-${useId().replace(/:/g, "")}`;
  const total = Math.max(0, Math.trunc(maximo));
  const encendidos = Math.max(0, Math.min(Math.trunc(cantidad) || 0, total));
  const x0 = x - ((total - 1) * PASO) / 2;

  return (
    <g aria-hidden="true" data-encendidos={encendidos}>
      <defs>
        <radialGradient id={id} cx="35%" cy="30%" r="75%">
          <stop offset="0" style={{ stopColor: "var(--luz-ambar-nucleo)" }} />
          <stop offset="1" style={{ stopColor: "var(--luz-ambar)" }} />
        </radialGradient>
      </defs>
      {Array.from({ length: total }, (_, i) => {
        const cx = x0 + i * PASO;
        const luz = i < encendidos;
        return (
          <g key={i}>
            <circle className="piloto-luz" cx={cx} cy={y} r={RADIO * 2} fill="var(--luz-halo)" opacity={luz ? 0.5 : 0} />
            <circle className="piloto-luz" cx={cx} cy={y} r={RADIO} fill={`url(#${id})`} opacity={luz ? 1 : 0} />
            <circle cx={cx} cy={y} r={RADIO} fill="none" stroke={luz ? "var(--laton-claro)" : "var(--laton-base)"} strokeWidth={0.9} />
          </g>
        );
      })}
    </g>
  );
}
