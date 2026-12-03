"use client";
import { useId, type KeyboardEvent } from "react";
import { useSonido } from "./ProveedorSonido";
import useFocoVisible from "./useFocoVisible";

/**
 * Interruptor envejecido del sonido ambiente, para la repisa (se coloca dentro del SVG).
 * Apagarlo no afecta a los sonidos de acción.
 */
export default function InterruptorAmbiente({ x, y }: { x: number; y: number }) {
  const { ambienteActivo, alternarAmbiente } = useSonido();
  const uid = useId().replace(/:/g, "");
  const ids = {
    cerco: `int-cerco-${uid}`,
    carril: `int-carril-${uid}`,
    boton: `int-boton-${uid}`,
    patina: `int-patina-${uid}`,
    luz: `int-luz-${uid}`,
    recorte: `int-recorte-${uid}`,
  };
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
      {/* Carril hundido en baquelita, cerco de latón gastado, botón de latón con pátina y piloto ámbar. */}
      <defs>
        <linearGradient id={ids.cerco} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: "var(--laton-gastado)" }} />
          <stop offset="0.5" style={{ stopColor: "var(--laton-base)" }} />
          <stop offset="1" style={{ stopColor: "var(--laton-oscuro)" }} />
        </linearGradient>
        <linearGradient id={ids.carril} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" />
          <stop offset="0.45" style={{ stopColor: "var(--baquelita)" }} />
          <stop offset="1" stopColor="#2a1f18" />
        </linearGradient>
        <radialGradient id={ids.boton} cx="36%" cy="30%" r="80%">
          <stop offset="0" style={{ stopColor: "var(--laton-gastado)" }} />
          <stop offset="0.55" style={{ stopColor: "var(--laton-base)" }} />
          <stop offset="1" style={{ stopColor: "var(--laton-oscuro)" }} />
        </radialGradient>
        <radialGradient id={ids.patina} cx="50%" cy="50%" r="50%">
          <stop offset="0.6" style={{ stopColor: "var(--laton-patina)", stopOpacity: 0 }} />
          <stop offset="1" style={{ stopColor: "var(--laton-patina)", stopOpacity: 0.75 }} />
        </radialGradient>
        <radialGradient id={ids.luz} cx="50%" cy="50%" r="50%">
          <stop offset="0" style={{ stopColor: "var(--luz-ambar)", stopOpacity: 0.85 }} />
          <stop offset="1" style={{ stopColor: "var(--luz-ambar)", stopOpacity: 0 }} />
        </radialGradient>
        <clipPath id={ids.recorte}>
          <circle r={10.5} />
        </clipPath>
      </defs>
      <g aria-hidden="true" pointerEvents="none" opacity={ambienteActivo ? 1 : 0.85}>
        {/* Cerco de latón gastado */}
        <rect x={8.8} y={10} width={66} height={34} rx={17} fill="#000" opacity={0.5} />
        <rect x={8} y={8} width={66} height={34} rx={17} fill={`url(#${ids.cerco})`} />
        <rect x={8} y={8} width={66} height={34} rx={17} style={{ fill: "var(--laton-patina)" }} opacity={0.25} />
        <path d="M14 13.5Q25 7.6 41 8.1" fill="none" stroke="var(--laton-gastado)" strokeWidth={1} strokeLinecap="round" opacity={0.8} />
        <path d="M63 40.6Q70 38 73 31" fill="none" stroke="var(--laton-borde)" strokeWidth={1} strokeLinecap="round" opacity={0.7} />
        {/* Carril hundido: baquelita con la sombra del cerco arriba */}
        <rect x={11} y={11} width={60} height={28} rx={14} fill={`url(#${ids.carril})`} />
        <rect x={11.5} y={11.5} width={59} height={27} rx={13.5} fill="none" stroke="#000" strokeOpacity={0.7} />
        <path d="M17 38.3H65" stroke="#ffdca0" strokeWidth={1} strokeLinecap="round" opacity={0.18} />
        {/* Piloto ámbar: se enciende con el sonido en marcha */}
        <circle cx={25} cy={25} r={3.6} fill="#000" opacity={0.7} />
        <circle className="interruptor-piloto" cx={25} cy={25} r={9} fill={`url(#${ids.luz})`} opacity={ambienteActivo ? 1 : 0} />
        <circle className="interruptor-piloto" cx={25} cy={25} r={2.6} style={{ fill: "var(--luz-ambar-nucleo)" }} opacity={ambienteActivo ? 1 : 0} />
        <circle cx={25} cy={25} r={2.6} style={{ fill: "var(--luz-apagada)" }} opacity={ambienteActivo ? 0 : 1} />
        {/* Botón de latón con pátina, estrías y punto de brillo; se desliza al otro extremo */}
        <g className="interruptor-boton" style={{ transform: `translate(${ambienteActivo ? 56 : 26}px, 25px)` }}>
          <circle r={11} cx={0.8} cy={1.6} fill="#000" opacity={0.55} />
          <circle r={11} fill="var(--laton-borde)" />
          <circle r={10.2} fill={`url(#${ids.boton})`} />
          <circle r={10.2} fill={`url(#${ids.patina})`} />
          <g clipPath={`url(#${ids.recorte})`}>
            {[-6, -3, 0, 3, 6].map((dx) => (
              <g key={dx}>
                <rect x={dx - 0.5} y={-11} width={1} height={22} fill="#000" opacity={0.28} />
                <rect x={dx + 0.5} y={-11} width={0.7} height={22} style={{ fill: "var(--laton-gastado)" }} opacity={0.3} />
              </g>
            ))}
          </g>
          <circle cx={-3.6} cy={-4} r={2} fill="#fff6d8" opacity={0.75} />
        </g>
      </g>
      {/* Etiqueta en dorado grabado: filo oscuro de 1 px debajo */}
      <text x={84} y={10} dominantBaseline="hanging" fill="#000" fillOpacity={0.75} aria-hidden="true" style={{ fontFamily: "var(--fuente-texto)", fontSize: "12px" }}>
        <tspan x={84}>Sonido</tspan>
        <tspan x={84} dy={15}>ambiente</tspan>
      </text>
      <text x={84} y={9} dominantBaseline="hanging" fill="var(--dorado-viejo)" aria-hidden="true" style={{ fontFamily: "var(--fuente-texto)", fontSize: "12px" }}>
        <tspan x={84}>Sonido</tspan>
        <tspan x={84} dy={15}>ambiente</tspan>
      </text>
      {/* Zona de clic: la llave y su rótulo */}
      <rect x={0} y={0} width={150} height={50} fill="transparent" />
      {foco && <rect x={5} y={5} width={72} height={40} rx={10} fill="none" stroke="var(--foco-anillo)" strokeWidth={3} data-foco="true" />}
    </g>
  );
}
