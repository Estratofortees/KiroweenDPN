import { useId } from "react";
import { PANEL } from "./geometriaPuesto";
import Tornillo from "./Tornillo";

const MOLDURA = 22; // grosor de la moldura de madera
const MARCO = 10; // separación del marco de latón respecto a la moldura

/** Panel de nogal con moldura, marco interior de latón fino y cuatro tornillos. Solo aspecto. */
export default function PanelMadera() {
  const uid = useId().replace(/:/g, "");
  const veta = `veta-${uid}`;
  const moldura = `moldura-${uid}`;
  const fondo = `fondo-${uid}`;
  const laton = `laton-${uid}`;
  const { x, y, ancho, alto } = PANEL;
  const ix = x + MOLDURA;
  const iy = y + MOLDURA;
  const iancho = ancho - 2 * MOLDURA;
  const ialto = alto - 2 * MOLDURA;
  const radio = { rx: "var(--radio-pieza)" } as const;

  return (
    <g aria-hidden="true">
      <defs>
        {/* Grano de madera: ruido estirado en horizontal, usado solo como máscara de alfa */}
        <filter id={veta} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.004 0.2" numOctaves={3} seed={7} result="ruido" />
          <feColorMatrix in="ruido" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1.8 -0.55" result="mascara" />
          <feComposite in="SourceGraphic" in2="mascara" operator="in" />
        </filter>
        <linearGradient id={moldura} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: "var(--madera-media)" }} />
          <stop offset="1" style={{ stopColor: "var(--madera-oscura)" }} />
        </linearGradient>
        <linearGradient id={fondo} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: "var(--madera-media)", stopOpacity: 0.55 }} />
          <stop offset="0.5" style={{ stopColor: "var(--madera-oscura)" }} />
          <stop offset="1" style={{ stopColor: "var(--madera-oscura)" }} />
        </linearGradient>
        <linearGradient id={laton} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: "var(--laton-claro)" }} />
          <stop offset="0.5" style={{ stopColor: "var(--laton-base)" }} />
          <stop offset="1" style={{ stopColor: "var(--laton-oscuro)" }} />
        </linearGradient>
      </defs>

      {/* Moldura */}
      <g style={{ filter: "var(--sombra-panel-filtro)" }}>
        <rect x={x} y={y} width={ancho} height={alto} style={radio} fill={`url(#${moldura})`} />
      </g>
      <rect x={x} y={y} width={ancho} height={alto} style={{ ...radio, opacity: "var(--madera-veta)" }} fill="var(--madera-oscura)" filter={`url(#${veta})`} />
      {/* Bisel de la moldura: luz arriba a la izquierda */}
      <path d={`M ${x + 1} ${y + alto - 2} V ${y + 1} H ${x + ancho - 2}`} fill="none" stroke="var(--texto-suave)" strokeWidth={1.5} opacity={0.18} />
      <path d={`M ${x + 2} ${y + alto - 1} H ${x + ancho - 1} V ${y + 2}`} fill="none" stroke="var(--fondo-escena)" strokeWidth={2} opacity={0.6} />

      {/* Placa interior hundida */}
      <rect x={ix} y={iy} width={iancho} height={ialto} style={radio} fill={`url(#${fondo})`} />
      <rect x={ix} y={iy} width={iancho} height={ialto} style={{ ...radio, opacity: "var(--madera-veta)" }} fill="var(--madera-media)" filter={`url(#${veta})`} />
      {/* Hundida: sombra arriba-izquierda, filo claro abajo-derecha */}
      <path d={`M ${ix} ${iy + ialto} V ${iy} H ${ix + iancho}`} fill="none" stroke="var(--fondo-escena)" strokeWidth={3} opacity={0.7} />
      <path d={`M ${ix} ${iy + ialto} H ${ix + iancho} V ${iy}`} fill="none" stroke="var(--texto-suave)" strokeWidth={1.2} opacity={0.14} />

      {/* Marco interior de latón fino */}
      <rect x={ix + MARCO} y={iy + MARCO} width={iancho - 2 * MARCO} height={ialto - 2 * MARCO} style={radio} fill="none" stroke={`url(#${laton})`} strokeWidth={2} />
      <rect x={ix + MARCO + 1.6} y={iy + MARCO + 1.6} width={iancho - 2 * MARCO - 3.2} height={ialto - 2 * MARCO - 3.2} style={radio} fill="none" stroke="var(--fondo-escena)" strokeWidth={0.8} opacity={0.5} />

      {/* Tornillos en las esquinas de la moldura */}
      <Tornillo x={x + MOLDURA / 2} y={y + MOLDURA / 2} giro={-20} />
      <Tornillo x={x + ancho - MOLDURA / 2} y={y + MOLDURA / 2} giro={35} />
      <Tornillo x={x + MOLDURA / 2} y={y + alto - MOLDURA / 2} giro={70} />
      <Tornillo x={x + ancho - MOLDURA / 2} y={y + alto - MOLDURA / 2} giro={-50} />
    </g>
  );
}
