import { useId } from "react";
import { PASACABLES, TARJETA_MINI } from "./geometriaPuesto";

/** Soporte inferior del tablero: x 120–1160, y 636–772. Cubre la repisa de cuero que trae pintada tablero-centro.webp. */
const R = { x: 120, y: 636, ancho: 1040, alto: 136 } as const;
const LISTON = 4;
/** Ranuras talladas que separan las zonas de la repisa (tarjeta | texto | interruptor). */
const RANURAS_X = [402, 976] as const;

/** Tornillo de cabeza ranurada, envejecido. */
function Tornillo({ cx, cy, giro }: { cx: number; cy: number; giro: number }) {
  return (
    <g transform={`translate(${cx} ${cy}) rotate(${giro})`}>
      <circle r={3.9} fill="rgba(0,0,0,0.55)" cx={0.6} cy={1} />
      <circle r={3.5} fill="var(--laton-borde)" />
      <circle r={2.9} fill="var(--laton-base)" />
      <circle r={2.9} fill="var(--laton-patina)" opacity={0.35} />
      <path d="M-2.3 -1.7A3 3 0 0 1 1.2 -2.8" fill="none" stroke="var(--laton-gastado)" strokeWidth={0.9} strokeLinecap="round" opacity={0.8} />
      <path d="M-2.4 0H2.4" stroke="var(--tinta-laton)" strokeWidth={1.1} strokeLinecap="round" />
    </g>
  );
}

/**
 * Repisa de madera: nogal con la veta en horizontal (brightness ≈ 0,7), bisel delante, sombra interior arriba,
 * listón fino de latón envejecido y el agujero del pasacables. Solo aspecto. El portatarjetas va aparte
 * (`PortaTarjetas`) porque lleva una parte por debajo y otra por encima de la tarjeta.
 */
export function RepisaMadera() {
  const uid = useId().replace(/:/g, "");
  const recorte = `rep-recorte-${uid}`;
  const sombraArriba = `rep-sombra-${uid}`;
  const liston = `rep-liston-${uid}`;
  const biselAbajo = `rep-bisel-${uid}`;
  const caida = `rep-caida-${uid}`;
  const agujero = `rep-agujero-${uid}`;
  const y2 = R.y + R.alto;
  return (
    <g aria-hidden="true" pointerEvents="none">
      <defs>
        <clipPath id={recorte}>
          <path d={`M${R.x} ${R.y}H${R.x + R.ancho}V${y2 - 6}Q${R.x + R.ancho} ${y2} ${R.x + R.ancho - 6} ${y2}H${R.x + 6}Q${R.x} ${y2} ${R.x} ${y2 - 6}Z`} />
        </clipPath>
        <linearGradient id={sombraArriba} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity={0.75} />
          <stop offset="0.35" stopColor="#000" stopOpacity={0.3} />
          <stop offset="1" stopColor="#000" stopOpacity={0} />
        </linearGradient>
        <linearGradient id={liston} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: "var(--laton-gastado)" }} />
          <stop offset="0.4" style={{ stopColor: "var(--laton-base)" }} />
          <stop offset="1" style={{ stopColor: "var(--laton-oscuro)" }} />
        </linearGradient>
        <linearGradient id={biselAbajo} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity={0} />
          <stop offset="1" stopColor="#000" stopOpacity={0.65} />
        </linearGradient>
        <linearGradient id={caida} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity={0.5} />
          <stop offset="1" stopColor="#000" stopOpacity={0} />
        </linearGradient>
        <radialGradient id={agujero} cx="50%" cy="40%" r="60%">
          <stop offset="0" stopColor="#000" />
          <stop offset="1" stopColor="#120a05" />
        </radialGradient>
      </defs>
      {/* Sombra que cae bajo el borde delantero */}
      <rect x={R.x + 4} y={y2} width={R.ancho - 8} height={14} fill={`url(#${caida})`} />
      <g clipPath={`url(#${recorte})`}>
        {/* Nogal HD, veta horizontal, algo más oscuro que el tablero (negro al 30 % ≈ brightness 0,7) */}
        <image href="/figma/texturas/nogal.webp" x={R.x} y={R.y - 150} width={R.ancho} height={585} preserveAspectRatio="none" />
        <rect x={R.x} y={R.y} width={R.ancho} height={R.alto} fill="#000" opacity={0.3} />
        {/* Sombra interior arriba, donde la repisa se mete bajo el tablero */}
        <rect x={R.x} y={R.y + LISTON} width={R.ancho} height={36} fill={`url(#${sombraArriba})`} />
        {/* Ranuras talladas: 1 px oscuro y 1 px claro al lado */}
        {RANURAS_X.map((x) => (
          <g key={x}>
            <rect x={x} y={R.y + 24} width={1} height={R.alto - 40} fill="#000" opacity={0.7} />
            <rect x={x + 1} y={R.y + 24} width={1} height={R.alto - 40} fill="#ffdca0" opacity={0.2} />
          </g>
        ))}
        {/* Bisel del borde delantero y de los costados */}
        <rect x={R.x} y={y2 - 7} width={R.ancho} height={7} fill={`url(#${biselAbajo})`} />
        <rect x={R.x} y={y2 - 7} width={R.ancho} height={1} fill="#ffdca0" opacity={0.28} />
        <rect x={R.x} y={R.y} width={1} height={R.alto} fill="#ffdca0" opacity={0.2} />
        <rect x={R.x + R.ancho - 2} y={R.y} width={2} height={R.alto} fill="#000" opacity={0.4} />
        {/* Listón de latón envejecido (4 px) en el borde superior */}
        <rect x={R.x} y={R.y} width={R.ancho} height={LISTON} fill={`url(#${liston})`} />
        <rect x={R.x} y={R.y} width={R.ancho} height={1} style={{ fill: "var(--laton-gastado)" }} opacity={0.85} />
        {[190, 430, 700, 905, 1100].map((x, i) => (
          <ellipse key={x} cx={x} cy={R.y + 2.6} rx={22 + (i % 3) * 9} ry={1.2} style={{ fill: "var(--laton-patina)" }} opacity={0.5} />
        ))}
        <rect x={R.x} y={R.y + LISTON} width={R.ancho} height={1} fill="#000" opacity={0.7} />
      </g>
      {/* Agujero del pasacables: el labio de latón va después del cable */}
      <ellipse cx={PASACABLES.x} cy={PASACABLES.y + 1} rx={15} ry={7} fill="#ffdca0" opacity={0.2} />
      <ellipse cx={PASACABLES.x} cy={PASACABLES.y} rx={15} ry={7} fill={`url(#${agujero})`} stroke="#000" strokeOpacity={0.8} />
    </g>
  );
}

/** Marco de latón envejecido atornillado a la repisa, con el hueco de la tarjeta en `TARJETA_MINI`. */
export function MarcoPortaTarjetas() {
  const uid = useId().replace(/:/g, "");
  const laton = `ptj-laton-${uid}`;
  const t = TARJETA_MINI;
  const x = t.x - 12;
  const y = t.y - 12;
  const w = t.ancho + 24;
  const h = t.alto + 24;
  return (
    <g aria-hidden="true" pointerEvents="none">
      <defs>
        <linearGradient id={laton} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: "var(--laton-gastado)" }} />
          <stop offset="0.3" style={{ stopColor: "var(--laton-base)" }} />
          <stop offset="1" style={{ stopColor: "var(--laton-oscuro)" }} />
        </linearGradient>
      </defs>
      <rect x={x + 1} y={y + 2.5} width={w} height={h} rx={3} fill="#000" opacity={0.55} />
      <rect x={x} y={y} width={w} height={h} rx={3} fill={`url(#${laton})`} />
      {/* Pátina en los huecos: esquinas interiores y junto a los tornillos */}
      <rect x={x} y={y} width={w} height={h} rx={3} style={{ fill: "var(--laton-patina)" }} opacity={0.22} />
      <rect x={x + 8} y={y + 3} width={w - 16} height={2} style={{ fill: "var(--laton-patina)" }} opacity={0.5} />
      <rect x={x + 8} y={y + h - 5} width={w - 16} height={2} style={{ fill: "var(--laton-patina)" }} opacity={0.5} />
      {/* Cantos con brillo gastado */}
      <path d={`M${x + 3} ${y + 0.6}H${x + w - 3}`} stroke="var(--laton-gastado)" strokeWidth={1.2} strokeLinecap="round" opacity={0.9} />
      <path d={`M${x + 0.6} ${y + 3}V${y + h - 3}`} stroke="var(--laton-gastado)" strokeWidth={1} opacity={0.5} />
      <path d={`M${x + 3} ${y + h - 0.6}H${x + w - 3}`} stroke="var(--laton-borde)" strokeWidth={1.2} opacity={0.8} />
      {/* Hueco de la tarjeta: sombra interior hacia dentro */}
      <rect x={t.x - 1} y={t.y - 1} width={t.ancho + 2} height={t.alto + 2} fill="#000" opacity={0.75} />
      <Tornillo cx={x + 5.5} cy={y + h / 2} giro={-28} />
      <Tornillo cx={x + w - 5.5} cy={y + h / 2} giro={37} />
    </g>
  );
}

/** Rieles laterales del portatarjetas: solapan 5 px el borde de la tarjeta y dejan sombra dentro del hueco. */
export function RielesPortaTarjetas() {
  const uid = useId().replace(/:/g, "");
  const riel = `riel-${uid}`;
  const sombraIzq = `riel-si-${uid}`;
  const sombraDer = `riel-sd-${uid}`;
  const sombraTop = `riel-st-${uid}`;
  const t = TARJETA_MINI;
  const ancho = 8;
  const xi = t.x - 3;
  const xd = t.x + t.ancho + 3 - ancho;
  const y = t.y - 3;
  const h = t.alto + 6;
  return (
    <g aria-hidden="true" pointerEvents="none">
      <defs>
        <linearGradient id={riel} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" style={{ stopColor: "var(--laton-gastado)" }} />
          <stop offset="0.35" style={{ stopColor: "var(--laton-base)" }} />
          <stop offset="1" style={{ stopColor: "var(--laton-oscuro)" }} />
        </linearGradient>
        <linearGradient id={sombraIzq} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity={0.5} />
          <stop offset="1" stopColor="#000" stopOpacity={0} />
        </linearGradient>
        <linearGradient id={sombraDer} x1="1" y1="0" x2="0" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity={0.5} />
          <stop offset="1" stopColor="#000" stopOpacity={0} />
        </linearGradient>
        <linearGradient id={sombraTop} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity={0.3} />
          <stop offset="1" stopColor="#000" stopOpacity={0} />
        </linearGradient>
      </defs>
      <rect x={t.x} y={t.y} width={t.ancho} height={7} fill={`url(#${sombraTop})`} />
      <rect x={xi + ancho} y={t.y} width={10} height={t.alto} fill={`url(#${sombraIzq})`} />
      <rect x={xd - 10} y={t.y} width={10} height={t.alto} fill={`url(#${sombraDer})`} />
      {[xi, xd].map((x, i) => (
        <g key={x}>
          <rect x={x + 0.8} y={y + 1.2} width={ancho} height={h} rx={1.5} fill="#000" opacity={0.45} />
          <rect x={x} y={y} width={ancho} height={h} rx={1.5} fill={`url(#${riel})`} transform={i ? `translate(${2 * x + ancho} 0) scale(-1 1)` : undefined} />
          <rect x={x + 1.5} y={y + 4} width={1} height={h - 8} style={{ fill: "var(--laton-gastado)" }} opacity={0.55} />
          <rect x={x} y={y + h * 0.55} width={ancho} height={h * 0.2} style={{ fill: "var(--laton-patina)" }} opacity={0.3} />
        </g>
      ))}
    </g>
  );
}
