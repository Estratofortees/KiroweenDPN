import { useId } from "react";
import Tornillo from "./Tornillo";

interface Props {
  texto: string;
  /** Centro de la placa. */
  x: number;
  y: number;
  ancho?: number;
  alto?: number;
}

const TEXTO_PX = 15; // igual que --texto-placa; sirve solo para estimar el ancho del texto
const ANCHO_EM = 0.58; // ancho medio de un carácter de Playfair Display Bold, en em
const FACTOR_MIN = 0.7;
const MARGEN_TORNILLOS = 18; // a cada lado, para no pisar los tornillos

/** Reduce el texto para que quepa en `anchoUtil`. Si aun así no cabe, devuelve `comprimir` con el ancho a forzar. */
export function ajusteTexto(texto: string, anchoUtil: number): { factor: number; comprimir?: number } {
  const natural = Math.max(texto.length, 1) * ANCHO_EM * TEXTO_PX;
  const factor = Math.max(FACTOR_MIN, Math.min(1, anchoUtil / natural));
  return natural * factor > anchoUtil ? { factor, comprimir: anchoUtil } : { factor };
}

/** Placa de latón grabada con el nombre de una party. */
export default function PlacaLaton({ texto, x, y, ancho = 156, alto = 34 }: Props) {
  const id = `placa-${useId().replace(/:/g, "")}`;
  const { factor, comprimir } = ajusteTexto(texto, ancho - 2 * MARGEN_TORNILLOS);
  const estiloTexto = {
    fontFamily: "var(--fuente-titulo)",
    fontWeight: 700,
    fontSize: `calc(var(--texto-placa) * ${factor})`,
  } as const;
  const propsTexto = { textAnchor: "middle" as const, dominantBaseline: "central" as const, textLength: comprimir, lengthAdjust: "spacingAndGlyphs" as const };

  return (
    <g transform={`translate(${x - ancho / 2} ${y - alto / 2})`} style={{ filter: "var(--sombra-pieza-filtro)" }}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: "var(--laton-claro)" }} />
          <stop offset="1" style={{ stopColor: "var(--laton-base)" }} />
        </linearGradient>
      </defs>
      <rect aria-hidden="true" width={ancho} height={alto} style={{ rx: "var(--radio-pieza)" }} fill={`url(#${id})`} stroke="var(--laton-borde)" strokeWidth={1} />
      {/* Filo de luz arriba, filo de sombra abajo */}
      <line aria-hidden="true" x1={5} y1={1.6} x2={ancho - 5} y2={1.6} stroke="var(--laton-brillo)" strokeWidth={1} opacity={0.55} />
      <line aria-hidden="true" x1={5} y1={alto - 1.6} x2={ancho - 5} y2={alto - 1.6} stroke="var(--tinta-laton)" strokeWidth={1} opacity={0.3} />
      <Tornillo x={9} y={alto / 2} radio={4} giro={-20} />
      <Tornillo x={ancho - 9} y={alto / 2} radio={4} giro={35} />
      {/* Texto grabado: reflejo claro debajo, tinta encima */}
      <text aria-hidden="true" x={ancho / 2} y={alto / 2 + 1.7} {...propsTexto} style={estiloTexto} fill="var(--laton-brillo)" opacity={0.55}>
        {texto}
      </text>
      <text x={ancho / 2} y={alto / 2 + 1} {...propsTexto} style={estiloTexto} fill="var(--tinta-laton)">
        {texto}
      </text>
    </g>
  );
}
