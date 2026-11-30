import type { EstadoLampara } from "../Lampara";
interface Props {
  estado: EstadoLampara;
  /** Centro de la lámpara. */
  x: number;
  y: number;
}
const TAMANO = 176; // la imagen incluye el halo; la lámpara mide 32 px
/**
 * Lámpara de 32 px. Un PNG por estado (public/figma/lampara). Hablando parpadea (animaciones.css).
 * Con prefers-reduced-motion queda fija.
 */
export default function Lampara({ estado, x, y }: Props) {
  return (
    <g aria-hidden="true" data-estado={estado}>
      <image
        href={`/figma/lampara/${estado}.png`}
        x={x - TAMANO / 2}
        y={y - TAMANO / 2}
        width={TAMANO}
        height={TAMANO}
        className={estado === "hablando" ? "lampara-halo" : undefined}
        pointerEvents="none"
      />
    </g>
  );
}
