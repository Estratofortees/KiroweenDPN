"use client";
import type { KeyboardEvent } from "react";
import { useSonido } from "./ProveedorSonido";
import useFocoVisible from "./useFocoVisible";

/**
 * Interruptor de latón del sonido ambiente, para la repisa (se coloca dentro del SVG).
 * Apagarlo no afecta a los sonidos de acción.
 */
export default function InterruptorAmbiente({ x, y }: { x: number; y: number }) {
  const { ambienteActivo, alternarAmbiente } = useSonido();
  const { foco, alFoco, alPerderFoco } = useFocoVisible();

  function alTeclear(e: KeyboardEvent<SVGGElement>) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      alternarAmbiente();
    }
  }

  return (
    <g
      role="switch"
      aria-checked={ambienteActivo}
      aria-label="Sonido ambiente"
      tabIndex={0}
      className="interruptor-ambiente"
      transform={`translate(${x} ${y})`}
      onClick={alternarAmbiente}
      onKeyDown={alTeclear}
      onFocus={alFoco}
      onBlur={alPerderFoco}
      style={{ cursor: "pointer" }}
    >
      {/* Una sola imagen (llave abierta): apagado se muestra volteada y atenuada. */}
      <image
        href="/figma/interruptor/abierto.webp"
        width={82}
        height={50}
        transform={ambienteActivo ? undefined : "translate(82 0) scale(-1 1)"}
        opacity={ambienteActivo ? 1 : 0.6}
        aria-hidden="true"
        pointerEvents="none"
      />
      <text x={84} y={9} dominantBaseline="hanging" fill="var(--texto-suave)" aria-hidden="true" style={{ fontFamily: "var(--fuente-texto)", fontSize: "12px" }}>
        <tspan x={84}>Sonido</tspan>
        <tspan x={84} dy={15}>ambiente</tspan>
      </text>
      {/* Zona de clic: la llave y su rótulo */}
      <rect x={0} y={0} width={150} height={50} fill="transparent" />
      {foco && <rect x={5} y={5} width={72} height={40} rx={10} fill="none" stroke="var(--foco-anillo)" strokeWidth={3} data-foco="true" />}
    </g>
  );
}
