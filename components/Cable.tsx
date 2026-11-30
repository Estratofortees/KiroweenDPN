import { COLORES_CABLE } from "@/config/lineas";
import type { Punto } from "@/lib/tipos";
import CableTrenzado, { type ColorCable } from "./visual/CableTrenzado";

interface CableProps {
  puntos: Punto[];
  /** Color del abonado (`Abonado.colorCable`), uno de `COLORES_CABLE`. */
  color: string;
  /** prefers-reduced-motion: sin balanceo. */
  reducido?: boolean;
  /** Enchufado y quieto: balanceo suave. */
  enReposo?: boolean;
}

const TONOS: ColorCable[] = ["granate", "verde", "azul", "mostaza"];

/** Tono de los tokens para un color de `COLORES_CABLE`. Un color desconocido se dibuja granate. */
export function tonoDeColor(color: string): ColorCable {
  const i = COLORES_CABLE.findIndex((c) => c.toLowerCase() === color.toLowerCase());
  return TONOS[i] ?? "granate";
}

/** Cordón del usuario. El aspecto está en visual/CableTrenzado. */
export default function Cable({ puntos, color, reducido = false, enReposo = false }: CableProps) {
  return <CableTrenzado puntos={puntos} tono={tonoDeColor(color)} reducido={reducido} enReposo={enReposo} />;
}
