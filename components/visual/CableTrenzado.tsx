import { useId } from "react";
import { caminoSuave } from "@/lib/cuerda";
import { desplazamientoSombra } from "@/lib/geometriaCable";
import type { Punto } from "@/lib/tipos";

export type ColorCable = "granate" | "verde" | "azul" | "mostaza";

interface Props {
  /** Recorrido de `lib/cuerda.ts`. Se dibuja tal cual, sin modificarlo. */
  puntos: Punto[];
  /** Uno de los cuatro colores de cable: toma sus tonos de `styles/tokens.css`. */
  tono: ColorCable;
}

const SEPARACION_MAXIMA_PX = 14; // separación de la sombra lejana donde más cuelga
const PUNTOS_CONTACTO = 4; // puntos de cada extremo que reciben la sombra de contacto
/** Textura de algodón trenzado (gris neutro) que se repite cada 30 px. */
export const TRENZADO = { href: "/figma/texturas/trenzado.webp", lado: 30 } as const;

/** Patrón SVG con la textura de trenzado. Va dentro de un <defs>. */
export function PatronTrenzado({ id }: { id: string }) {
  return (
    <pattern id={id} patternUnits="userSpaceOnUse" width={TRENZADO.lado} height={TRENZADO.lado}>
      <image href={TRENZADO.href} width={TRENZADO.lado} height={TRENZADO.lado} />
    </pattern>
  );
}

/**
 * Cordón del abonado: sombra lejana, sombras de contacto, borde, cuerpo, trenzado (multiply),
 * luz del trenzado (overlay) y brillo. Los extremos son rectos (butt) para empalmar con el muelle
 * o con la clavija macho. Solo aspecto. Con menos de dos puntos no dibuja nada.
 */
export default function CableTrenzado({ puntos, tono }: Props) {
  const uid = useId().replace(/:/g, "");
  if (puntos.length < 2) return null;

  const trazo = puntos;
  const desplazamientos = desplazamientoSombra(trazo, SEPARACION_MAXIMA_PX);
  const lejana = trazo.map((p, i) => ({ x: p.x + desplazamientos[i].x + 3, y: p.y + desplazamientos[i].y + 4 }));

  const d = caminoSuave(trazo, true);
  const dLejana = caminoSuave(lejana, true);
  const dContactoFin = caminoSuave(trazo.slice(-PUNTOS_CONTACTO));
  const dContactoInicio = caminoSuave(trazo.slice(0, PUNTOS_CONTACTO));
  const trenzado = `url(#${uid}-trenzado)`;
  const capa = { fill: "none", strokeLinecap: "butt", strokeLinejoin: "round" } as const;

  return (
    <g data-capa="cable" data-tono={tono} pointerEvents="none" aria-hidden="true">
      <defs>
        <filter id={`${uid}-contacto`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation={1.5} />
        </filter>
        <filter id={`${uid}-lejana`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation={5} />
        </filter>
        <PatronTrenzado id={`${uid}-trenzado`} />
      </defs>
      <path {...capa} d={dLejana} stroke="var(--tinta)" strokeWidth={6} opacity={0.22} filter={`url(#${uid}-lejana)`} />
      {[dContactoInicio, dContactoFin].map((dc, i) => (
        <path
          key={i}
          {...capa}
          d={dc}
          stroke="var(--tinta)"
          strokeWidth={6}
          opacity={0.5}
          transform="translate(2 3)"
          filter={`url(#${uid}-contacto)`}
        />
      ))}
      <path {...capa} d={d} stroke={`var(--cable-${tono}-oscuro)`} strokeWidth={7.5} />
      <path {...capa} d={d} stroke={`var(--cable-${tono})`} strokeWidth={6} />
      <path {...capa} d={d} stroke={trenzado} strokeWidth={6} opacity={0.9} style={{ mixBlendMode: "multiply" }} />
      <path {...capa} d={d} stroke={trenzado} strokeWidth={6} opacity={0.5} style={{ mixBlendMode: "overlay" }} />
      <path {...capa} d={d} stroke="white" strokeWidth={1.4} opacity={0.18} transform="translate(-1.2 -0.6)" />
    </g>
  );
}
