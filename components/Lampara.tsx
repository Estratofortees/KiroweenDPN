export type EstadoLampara = "apagada" | "encendida" | "hablando";

interface Props {
  estado: EstadoLampara;
  x: number;
  y: number;
}

export default function Lampara({ estado, x, y }: Props) {
  const fill = estado === "apagada" ? "#1a1410" : "var(--color-ambar)";
  return (
    <g aria-hidden="true">
      {estado === "hablando" && <circle cx={x} cy={y} r={16} fill="var(--color-ambar)" opacity={0.35} />}
      <circle cx={x} cy={y} r={9} fill={fill} stroke="var(--color-laton)" />
    </g>
  );
}
