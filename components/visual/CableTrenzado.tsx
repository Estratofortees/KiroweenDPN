import { useId } from "react";
import { caminoSvg } from "@/lib/cuerda";
import { desplazamientoSombra } from "@/lib/geometriaCable";
import type { Punto } from "@/lib/tipos";

export type ColorCable = "granate" | "verde" | "azul" | "mostaza";

interface Props {
  /** Recorrido de `lib/cuerda.ts`. Se dibuja tal cual, sin modificarlo. */
  puntos: Punto[];
  /** Uno de los cuatro colores de cable: toma sus tonos de `styles/tokens.css`. */
  tono: ColorCable;
  /** Con movimiento reducido no hay balanceo. */
  reducido?: boolean;
  /** El cable está enchufado y quieto: se balancea suavemente. */
  enReposo?: boolean;
}

const SALIDA_VERTICAL_PX = 24; // tramo vertical que sale de la clavija
const SEPARACION_MAXIMA_PX = 14; // separación de la sombra lejana donde más cuelga
const PUNTOS_CONTACTO = 4; // puntos de cada extremo que reciben la sombra de contacto

const tokens = (t: ColorCable) => ({
  base: `var(--cable-${t})`,
  oscuro: `var(--cable-${t}-oscuro)`,
  brillo: `var(--cable-${t}-brillo)`,
});

/**
 * Cordón del abonado: sombra lejana, sombra de contacto y cinco capas de trazo.
 * Solo aspecto. Devuelve un grupo SVG que el montaje coloca delante del panel y detrás de las placas.
 * Con menos de dos puntos no dibuja nada.
 */
export default function CableTrenzado({ puntos, tono, reducido = false, enReposo = false }: Props) {
  const uid = useId().replace(/:/g, "");
  if (puntos.length < 2) return null;

  const fin = puntos[puntos.length - 1];
  const trazo = [...puntos.slice(0, -1), { x: fin.x, y: fin.y + SALIDA_VERTICAL_PX }, fin];
  const desplazamientos = desplazamientoSombra(trazo, SEPARACION_MAXIMA_PX);
  const lejana = trazo.map((p, i) => ({ x: p.x + desplazamientos[i].x + 3, y: p.y + desplazamientos[i].y + 4 }));

  const d = caminoSvg(trazo);
  const dLejana = caminoSvg(lejana);
  const dContactoFin = caminoSvg(trazo.slice(-PUNTOS_CONTACTO));
  const dContactoInicio = caminoSvg(trazo.slice(0, PUNTOS_CONTACTO));
  const c = tokens(tono);
  const capa = { fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const;
  const balanceo = enReposo && !reducido;
  const pivote = { transformOrigin: `${fin.x}px ${fin.y}px` };

  return (
    <g data-capa="cable" data-tono={tono} pointerEvents="none" aria-hidden="true">
      <defs>
        <filter id={`${uid}-contacto`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation={1.5} />
        </filter>
        <filter id={`${uid}-lejana`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation={5} />
        </filter>
      </defs>
      <g className={balanceo ? "cable-balanceo" : undefined} style={pivote}>
        <g className={balanceo ? "cable-balanceo-sombra" : undefined}>
          <path
            {...capa}
            d={dLejana}
            stroke="var(--tinta)"
            strokeWidth={6}
            opacity={0.22}
            filter={`url(#${uid}-lejana)`}
          />
        </g>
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
        <path {...capa} d={d} stroke={c.oscuro} strokeWidth="var(--cable-ancho-borde)" />
        <path {...capa} d={d} stroke={c.base} strokeWidth="var(--cable-ancho-cuerpo)" />
        <path {...capa} d={d} stroke={c.brillo} strokeWidth="var(--cable-ancho-relieve)" />
        <path
          {...capa}
          d={d}
          stroke="var(--laton-brillo)"
          strokeWidth="var(--cable-ancho-brillo)"
          opacity={0.55}
        />
        <path
          {...capa}
          d={d}
          stroke={c.oscuro}
          strokeWidth="var(--cable-ancho-cuerpo)"
          strokeLinecap="butt"
          strokeDasharray="var(--cable-trenzado)"
          opacity={0.45}
        />
      </g>
    </g>
  );
}
