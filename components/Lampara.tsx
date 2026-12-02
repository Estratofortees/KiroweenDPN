import LamparaVisual from "./visual/Lampara";

export type EstadoLampara = "apagada" | "encendida" | "hablando";

interface Props {
  estado: EstadoLampara;
  x: number;
  y: number;
  /** Parpadeo de «comunica» tras un enchufe fallido. Al terminar vuelve a `estado`. */
  comunica?: boolean;
}

/** Lámpara de una línea. El aspecto y las animaciones están en visual/Lampara y styles/animaciones.css. */
export default function Lampara({ estado, x, y, comunica = false }: Props) {
  return <LamparaVisual estado={estado} x={x} y={y} comunica={comunica} />;
}
