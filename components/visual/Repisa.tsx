import { useId, type ReactNode } from "react";
import { PASACABLES, REPISA, TARJETA_MINI } from "./geometriaPuesto";

interface Props {
  /** Nombre del abonado para la tarjeta mini. */
  nombre: string;
  /** Color CSS del cable y su nombre ("granate"). */
  colorCable: string;
  nombreColor: string;
  /** Indicación bajo la clavija macho; vacía cuando el cable no está en reposo. */
  indicacion?: string;
  /** Controles de la repisa (interruptor de ambiente). */
  children?: ReactNode;
}

const PESPUNTE = 8;

/**
 * Repisa de cuero con grano y pespunte, barra de latón, fondo del pasacables y tarjeta mini.
 * El labio del pasacables va aparte (`LabioPasacables`) para dibujarlo encima del cordón.
 */
export default function Repisa({ nombre, colorCable, nombreColor, indicacion, children }: Props) {
  const uid = useId().replace(/:/g, "");
  const grano = `repisa-grano-${uid}`;
  const barra = `repisa-barra-${uid}`;
  const papelGrano = `repisa-papel-${uid}`;
  const { x, y, ancho, alto } = REPISA;
  const cy = y + REPISA.barra;
  const t = TARJETA_MINI;

  return (
    <g>
      <defs>
        <filter id={grano} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={3} result="ruido" />
          <feColorMatrix in="ruido" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.9 -0.35" result="mascara" />
          <feComposite in="SourceGraphic" in2="mascara" operator="in" />
        </filter>
        <filter id={papelGrano} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="1.2" numOctaves={1} seed={11} result="ruido" />
          <feColorMatrix in="ruido" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.5 -0.25" result="mascara" />
          <feComposite in="SourceGraphic" in2="mascara" operator="in" />
        </filter>
        <linearGradient id={barra} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: "var(--laton-brillo)" }} />
          <stop offset="0.4" style={{ stopColor: "var(--laton-claro)" }} />
          <stop offset="1" style={{ stopColor: "var(--laton-oscuro)" }} />
        </linearGradient>
      </defs>

      {/* Cuero */}
      <g aria-hidden="true">
        <g style={{ filter: "var(--sombra-panel-filtro)" }}>
          <rect x={x} y={cy} width={ancho} height={alto - REPISA.barra} style={{ rx: "var(--radio-pieza)" }} fill="var(--cuero)" />
        </g>
        <rect x={x} y={cy} width={ancho} height={alto - REPISA.barra} style={{ rx: "var(--radio-pieza)" }} fill="var(--fondo-escena)" filter={`url(#${grano})`} opacity={0.6} />
        <rect
          x={x + PESPUNTE}
          y={cy + PESPUNTE}
          width={ancho - 2 * PESPUNTE}
          height={alto - REPISA.barra - 2 * PESPUNTE}
          style={{ rx: "var(--radio-pieza)" }}
          fill="none"
          stroke="var(--cuero-pespunte)"
          strokeWidth={1.2}
          strokeDasharray="5 4"
        />
        {/* Barra de latón */}
        <rect x={x - 6} y={y} width={ancho + 12} height={REPISA.barra} style={{ rx: "var(--radio-pieza)" }} fill={`url(#${barra})`} stroke="var(--laton-borde)" strokeWidth={0.8} />
        {/* Fondo del pasacables */}
        <ellipse cx={PASACABLES.x} cy={PASACABLES.y} rx={22} ry={10} fill="var(--fondo-escena)" />
        <ellipse cx={PASACABLES.x} cy={PASACABLES.y + 1} rx={17} ry={7} fill="var(--tinta)" />
      </g>

      {/* Tarjeta de abonado mini */}
      <g transform={`translate(${t.x} ${t.y})`}>
        <g aria-hidden="true">
          <g style={{ filter: "var(--sombra-pieza-filtro)" }}>
            <rect width={t.ancho} height={t.alto} style={{ rx: "var(--radio-pieza)" }} fill="var(--papel)" />
          </g>
          <rect width={t.ancho} height={t.alto} style={{ rx: "var(--radio-pieza)" }} fill="var(--madera-media)" filter={`url(#${papelGrano})`} opacity={0.35} />
        </g>
        <text x={14} y={24} fill="var(--tinta)" style={{ fontFamily: "var(--fuente-texto)", fontSize: "var(--texto-etiqueta)", letterSpacing: "0.08em" }}>
          ABONADO
        </text>
        <text x={14} y={56} fill="var(--tinta)" style={{ fontFamily: "var(--fuente-tarjeta)", fontSize: "22px" }} textLength={nombre.length > 14 ? t.ancho - 28 : undefined} lengthAdjust="spacingAndGlyphs">
          {nombre}
        </text>
        <line x1={14} y1={64} x2={t.ancho - 14} y2={64} stroke="var(--tinta)" strokeWidth={1} strokeDasharray="1 3" aria-hidden="true" />
        <rect x={14} y={78} width={26} height={8} rx={4} fill={colorCable} stroke="var(--tinta)" strokeWidth={0.8} aria-hidden="true" />
        <text x={48} y={86} fill="var(--tinta)" style={{ fontFamily: "var(--fuente-tarjeta)", fontSize: "var(--texto-cuerpo)" }}>
          {`Cable ${nombreColor}`}
        </text>
      </g>

      {indicacion && (
        <text
          x={PASACABLES.x}
          y={PASACABLES.y + 44}
          textAnchor="middle"
          fill="var(--texto-suave)"
          style={{ fontFamily: "var(--fuente-titulo)", fontStyle: "italic", fontSize: "var(--texto-cursiva)" }}
        >
          {indicacion}
        </text>
      )}

      {children}
    </g>
  );
}

/** Labio de latón del pasacables: tapa el cordón donde entra en la repisa. */
export function LabioPasacables() {
  const uid = useId().replace(/:/g, "");
  const grad = `labio-${uid}`;
  return (
    <g aria-hidden="true" pointerEvents="none">
      <defs>
        <linearGradient id={grad} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: "var(--laton-brillo)" }} />
          <stop offset="0.5" style={{ stopColor: "var(--laton-base)" }} />
          <stop offset="1" style={{ stopColor: "var(--laton-borde)" }} />
        </linearGradient>
      </defs>
      <path
        d={`M ${PASACABLES.x - 22} ${PASACABLES.y} A 22 10 0 0 0 ${PASACABLES.x + 22} ${PASACABLES.y} L ${PASACABLES.x + 17} ${PASACABLES.y} A 17 6 0 0 1 ${PASACABLES.x - 17} ${PASACABLES.y} Z`}
        fill={`url(#${grad})`}
        stroke="var(--laton-borde)"
        strokeWidth={0.6}
      />
    </g>
  );
}
