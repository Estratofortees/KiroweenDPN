import type { ReactNode } from "react";
import { INDICACION, PASACABLES, TARJETA_MINI } from "./geometriaPuesto";
import { MarcoPortaTarjetas, RepisaMadera, RielesPortaTarjetas } from "./RepisaMadera";
import TarjetaPapel from "./TarjetaPapel";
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
  /** Número de abonado de la tarjeta ("03"), o null mientras se asigna. */
  numero: string | null;
  /** Color CSS del cable y su nombre ("granate"). */
  colorCable: string;
  nombreColor: string;
  /** Ayuda junto a la clavija macho. Solo se pasa hasta el primer enchufe de la sesión. */
  indicacion?: string;
  /** El cable está en reposo en la repisa: la ayuda se ve; si no, se apaga con un fundido. */
  ayudaVisible?: boolean;
  /** Nombre de la línea en la que estás enchufado, o undefined en reposo. */
  lineaConectada?: string;
  /** Personas de esa línea. */
  personas?: PersonaLinea[];
  /** Controles de la repisa (interruptor de ambiente). */
  children?: ReactNode;
}
/**
 * Repisa de madera, portatarjetas con la tarjeta de abonado mini e indicación central. Todo se dibuja en
 * código encima de tablero-centro.webp (ver RepisaMadera). Los textos van en un foreignObject para apilarlos
 * en columna. El labio va aparte (`LabioPasacables`).
 */
export default function Repisa({ nombre, numero, colorCable, nombreColor, indicacion, ayudaVisible = false, lineaConectada, personas = [], children }: Props) {
  const t = TARJETA_MINI;
  const c = INDICACION;
  return (
    <g>
      <RepisaMadera />
      <MarcoPortaTarjetas />
      <foreignObject x={t.x} y={t.y} width={t.ancho} height={t.alto} pointerEvents="none">
        <TarjetaPapel variante="mini" numero={numero} nombre={nombre} colorCable={colorCable} nombreColor={nombreColor} />
      </foreignObject>
      <RielesPortaTarjetas />
      <foreignObject x={c.centroX - c.ancho / 2} y={lineaConectada ? c.y : c.yReposo} width={c.ancho} height={c.alto} pointerEvents="none">
        {lineaConectada ? (
          <div className="indicacion">
            <span className="indicacion-titulo">{`Connected to ${lineaConectada}`}</span>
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
            <span className="indicacion-titulo">Connect your cable to a socket</span>
            <span className="indicacion-ayuda">If lamps are on it means a member is connected</span>
          </div>
        )}
      </foreignObject>
      {indicacion && (
        <text className="ayuda-brillo" data-visible={ayudaVisible || undefined} x={838} y={588} dominantBaseline="text-before-edge" fill="var(--luz-ambar)" style={{ fontFamily: "var(--fuente-texto)", fontSize: "12px" }}>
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
