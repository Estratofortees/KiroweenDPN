import { caminoSvg } from "@/lib/cuerda";
import type { Punto } from "@/lib/tipos";

export default function Cable({ puntos, color }: { puntos: Punto[]; color: string }) {
  return <path d={caminoSvg(puntos)} stroke={color} strokeWidth={5} fill="none" strokeLinecap="round" />;
}
