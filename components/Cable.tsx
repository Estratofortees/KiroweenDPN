import { useId } from "react";
import { caminoSvg } from "@/lib/cuerda";
import type { Punto } from "@/lib/tipos";

interface CableProps {
  puntos: Punto[];
  color: string;
  /** prefers-reduced-motion: dibuja el cordón sin balanceo (tramo recto). */
  reducido?: boolean;
}

const SALIDA_VERTICAL_PX = 24; // tramo vertical que sale de la clavija
const LABIO_PX = 36; // zona que se oscurece bajo el labio de latón
const PUNTOS_CONTACTO = 4; // últimos puntos que reciben la sombra de contacto

const OSCURO = (c: string, pct: number) => `color-mix(in srgb, ${c}, black ${pct}%)`;
const CLARO = (c: string, pct: number) => `color-mix(in srgb, ${c}, white ${pct}%)`;

/** Cordón del usuario: sombras, cinco capas de trazo y fundido bajo el pasacables. */
export default function Cable({ puntos, color, reducido = false }: CableProps) {
  const id = useId();
  if (puntos.length === 0) return null;

  const origen = puntos[0];
  const fin = puntos[puntos.length - 1];

  // Sin balanceo: solo los extremos, que son los que fija la cuerda.
  const base = reducido ? [origen, fin] : puntos;
  // Sale vertical de la clavija: un punto justo debajo del extremo.
  const trazo = [...base.slice(0, -1), { x: fin.x, y: fin.y + SALIDA_VERTICAL_PX }, fin];
  const d = caminoSvg(trazo);
  const dContacto = caminoSvg(trazo.slice(-PUNTOS_CONTACTO));

  const gradLabio = `${id}-labio`;
  const blurContacto = `${id}-contacto`;
  const blurLejana = `${id}-lejana`;

  const capa = { d, fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const;

  return (
    <g pointerEvents="none" aria-hidden="true">
      <defs>
        <filter id={blurContacto} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation={1.5} />
        </filter>
        <filter id={blurLejana} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation={5} />
        </filter>
        {/* Oscurece el cordón al acercarse al pasacables de la repisa. */}
        <linearGradient
          id={gradLabio}
          gradientUnits="userSpaceOnUse"
          x1={origen.x}
          y1={origen.y}
          x2={origen.x}
          y2={origen.y - LABIO_PX}
        >
          <stop offset="0" stopColor="var(--madera-oscura)" stopOpacity={1} />
          <stop offset="1" stopColor="var(--madera-oscura)" stopOpacity={0} />
        </linearGradient>
      </defs>

      {/* Sombra lejana: se separa y se difumina hacia abajo. */}
      <path
        {...capa}
        stroke="var(--tinta)"
        strokeWidth={6}
        opacity={0.22}
        transform="translate(5 16)"
        filter={`url(#${blurLejana})`}
      />
      {/* Sombra de contacto: pegada cerca de la clavija. */}
      <path
        {...capa}
        d={dContacto}
        stroke="var(--tinta)"
        strokeWidth={6}
        opacity={0.5}
        transform="translate(2 3)"
        filter={`url(#${blurContacto})`}
      />

      {/* Capas del trazo. */}
      <path {...capa} stroke={OSCURO(color, 30)} strokeWidth={7} />
      <path {...capa} stroke={color} strokeWidth={5.2} />
      <path {...capa} stroke={CLARO(color, 18)} strokeWidth={3} />
      <path {...capa} stroke={CLARO(color, 45)} strokeWidth={1.2} opacity={0.7} />
      <path
        {...capa}
        stroke={OSCURO(color, 45)}
        strokeWidth={5.2}
        strokeLinecap="butt"
        strokeDasharray="0.9 1.9"
        opacity={0.45}
      />

      {/* Fundido bajo el labio de latón. */}
      <path {...capa} stroke={`url(#${gradLabio})`} strokeWidth={7.4} />
    </g>
  );
}
