import type { ReactNode } from "react";
import { INDICACION, PASACABLES, TARJETA_MINI } from "./geometriaPuesto";
/** Una persona de la línea en la que estás, para la fila de la indicación central. */
export interface PersonaLinea {
  identity: string;
  nombre: string;
  hablando: boolean;
  /** Eres tú. */
  propia: boolean;
}
interface Props {
  /** Nombre del abonado para la tarjeta mini. */
  nombre: string;
  /** Número de abonado de la tarjeta ("07"). */
  numero: string;
  /** Color CSS del cable y su nombre ("granate"). */
  colorCable: string;
  nombreColor: string;
  /** Indicación junto a la clavija macho; vacía cuando el cable no está en reposo. */
  indicacion?: string;
  /** Nombre de la línea en la que estás enchufado, o undefined en reposo. */
  lineaConectada?: string;
  /** Personas de esa línea. */
  personas?: PersonaLinea[];
  /** Controles de la repisa (interruptor de ambiente). */
  children?: ReactNode;
}
/**
 * Tarjeta de abonado mini e indicación central de la repisa. La repisa de cuero, la barra de latón y
 * el agujero del pasacables ya están en fondos/tablero.png; el papel es tarjeta-mini/papel.png.
 * Los textos van en un foreignObject para apilarlos en columna como en Figma. El labio va aparte
 * (`LabioPasacables`).
 */
export default function Repisa({ nombre, numero, colorCable, nombreColor, indicacion, lineaConectada, personas = [], children }: Props) {
  const t = TARJETA_MINI;
  const c = INDICACION;
  return (
    <g>
      <image href="/figma/tarjeta-mini/papel.webp" x={t.x - 12} y={t.y - 12} width={254} height={99} aria-hidden="true" />
      <foreignObject x={t.textoX} y={t.textoY} width={t.x + t.ancho - t.textoX} height={t.y + t.alto - t.textoY} pointerEvents="none">
        <div className="mini-tarjeta">
          <span className="mini-tarjeta-etiqueta">{`Abonado Nº ${numero}`}</span>
          <span className="mini-tarjeta-nombre">{nombre}</span>
          <span className="mini-tarjeta-cable">
            <span className="mini-tarjeta-muestra" style={{ background: colorCable }} aria-hidden="true" />
            {`Cable ${nombreColor}`}
          </span>
        </div>
      </foreignObject>
      <foreignObject x={c.centroX - c.ancho / 2} y={lineaConectada ? c.y : c.yReposo} width={c.ancho} height={c.alto} pointerEvents="none">
        {lineaConectada ? (
          <div className="indicacion">
            <span className="indicacion-titulo">{`Conectada a ${lineaConectada}`}</span>
            <span className="indicacion-personas">
              {personas.map((p) => (
                <span key={p.identity} className="indicacion-persona" data-hablando={p.hablando || undefined}>
                  <span className="indicacion-punto" aria-hidden="true" />
                  {p.nombre}
                  {p.propia ? " (tú)" : ""}
                  {p.hablando ? " · hablando" : ""}
                </span>
              ))}
            </span>
            <span className="indicacion-ayuda">Tira del cable o haz doble clic en la clavija para colgar</span>
          </div>
        ) : (
          <div className="indicacion">
            <span className="indicacion-titulo">Arrastra tu cable hasta una clavija</span>
            <span className="indicacion-ayuda">Las lámparas encendidas tienen gente dentro</span>
          </div>
        )}
      </foreignObject>
      {indicacion && (
        <text x={838} y={588} dominantBaseline="text-before-edge" fill="var(--luz-ambar)" style={{ fontFamily: "var(--fuente-texto)", fontSize: "12px" }}>
          {indicacion}
        </text>
      )}
      {children}
    </g>
  );
}
/** Labio de latón del pasacables: va por encima del cordón para que entre por debajo. */
export function LabioPasacables() {
  return (
    <image href="/figma/pasacables/labio.webp" x={PASACABLES.x - 21} y={PASACABLES.y - 13} width={42} height={26} aria-hidden="true" pointerEvents="none" />
  );
}
