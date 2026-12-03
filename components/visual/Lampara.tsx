import type { EstadoLampara } from "../Lampara";
interface Props {
  estado: EstadoLampara;
  /** Centro de la lámpara. */
  x: number;
  y: number;
  /** Aviso de «comunica»: 3 destellos alternando hablando.png y apagada.png. */
  comunica?: boolean;
}
const TAMANO = 176; // la imagen incluye el halo; la lámpara mide 32 px
/**
 * Lámpara de 32 px. Una imagen por estado (public/figma/lampara). Hablando parpadea (animaciones.css).
 * Con prefers-reduced-motion queda fija.
 */
export default function Lampara({ estado, x, y, comunica = false }: Props) {
  const caja = { x: x - TAMANO / 2, y: y - TAMANO / 2, width: TAMANO, height: TAMANO };
  if (comunica) {
    // Debajo la lámpara apagada; encima la encendida, que se apaga y enciende a pasos.
    return (
      <g aria-hidden="true" data-estado="comunica">
        <image href="/figma/lampara/apagada.webp" {...caja} pointerEvents="none" />
        <image href="/figma/lampara/hablando.webp" {...caja} className="lampara-comunica" pointerEvents="none" />
      </g>
    );
  }
  return (
    <g aria-hidden="true" data-estado={estado}>
      <image
        href={`/figma/lampara/${estado}.webp`}
        {...caja}
        className={estado === "hablando" ? "lampara-halo" : undefined}
        pointerEvents="none"
      />
    </g>
  );
}
