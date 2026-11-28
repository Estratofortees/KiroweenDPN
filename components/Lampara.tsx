export type EstadoLampara = "apagada" | "encendida" | "hablando";

interface Props {
  estado: EstadoLampara;
  x: number;
  y: number;
}

const ESTILOS = `
@keyframes lampara-parpadeo {
  0%, 100% { opacity: 0.45; }
  50% { opacity: 0.15; }
}
.lampara-halo { animation: lampara-parpadeo 1.6s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) {
  .lampara-halo { animation: none; opacity: 0.35; }
}
`;

export default function Lampara({ estado, x, y }: Props) {
  const fill = estado === "apagada" ? "var(--color-nogal)" : "var(--color-ambar)";
  return (
    <g aria-hidden="true">
      <style>{ESTILOS}</style>
      {estado === "hablando" && (
        <circle className="lampara-halo" cx={x} cy={y} r={16} fill="var(--color-ambar)" opacity={0.35} />
      )}
      <circle cx={x} cy={y} r={9} fill={fill} stroke="var(--color-laton)" />
    </g>
  );
}
