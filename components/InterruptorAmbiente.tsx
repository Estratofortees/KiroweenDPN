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
      <text
        x={-30}
        y={0}
        textAnchor="end"
        dominantBaseline="central"
        fill="var(--texto-suave)"
        aria-hidden="true"
        style={{ fontFamily: "var(--fuente-texto)", fontSize: "var(--texto-etiqueta)" }}
      >
        Sonido ambiente
      </text>
      {/* Zona de clic algo mayor que la palanca */}
      <rect x={-26} y={-16} width={52} height={32} fill="transparent" />
      <rect x={-18} y={-10} width={36} height={20} rx={10} fill="var(--luz-apagada)" stroke="var(--laton-borde)" strokeWidth={1} />
      {/* La posición de la palanca y el relleno distinguen el estado, no solo el color. */}
      <circle
        cx={ambienteActivo ? 8 : -8}
        cy={0}
        r={7}
        fill={ambienteActivo ? "var(--laton-claro)" : "var(--laton-oscuro)"}
        stroke="var(--laton-borde)"
        strokeWidth={0.8}
      />
      {foco && (
        <rect x={-23.5} y={-15.5} width={47} height={31} rx={15.5} fill="none" stroke="var(--foco-anillo)" strokeWidth={3} data-foco="true" />
      )}
    </g>
  );
}
