import { useId } from "react";
import { PatronTrenzado, type ColorCable } from "./CableTrenzado";

interface Props {
  tono: ColorCable;
  /** Opción elegida: aro de latón de 2 px alrededor. */
  marcado?: boolean;
}

/** Muestra de 40×40 del selector de color: un aro de cordón de radio 13 dibujado como el cable. Solo aspecto. */
export default function MuestraCordon({ tono, marcado = false }: Props) {
  const uid = useId().replace(/:/g, "");
  return (
    <svg width={40} height={40} viewBox="0 0 40 40" aria-hidden="true" className="muestra-cordon">
      <defs>
        <PatronTrenzado id={`${uid}-trenzado`} />
      </defs>
      {marcado && <circle cx={20} cy={20} r={19} fill="none" stroke="var(--laton-base)" strokeWidth={2} />}
      <circle cx={20} cy={20} r={13} fill="none" stroke={`var(--cable-${tono}-oscuro)`} strokeWidth={9} />
      <circle cx={20} cy={20} r={13} fill="none" stroke={`var(--cable-${tono})`} strokeWidth={7.5} />
      <circle cx={20} cy={20} r={13} fill="none" stroke={`url(#${uid}-trenzado)`} strokeWidth={7.5} opacity={0.9} style={{ mixBlendMode: "multiply" }} />
    </svg>
  );
}
