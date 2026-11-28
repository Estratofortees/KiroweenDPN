import type { Linea } from "@/lib/tipos";
import Lampara, { type EstadoLampara } from "./Lampara";

interface Props {
  linea: Linea;
  centro: { x: number; y: number };
  ocupacion: number;
  pilotos?: number; // min(ocupacion, 4); si se omite se deriva de ocupacion
  lampara: EstadoLampara;
  alActivar: (lineaId: string) => void; // Enter, Espacio o doble clic: enchufar el cable propio
}

const MAX_PILOTOS = 4;

const ESTILOS = `
.clavija:focus { outline: none; }
.clavija:focus-visible {
  outline: 2px solid var(--color-ambar);
  outline-offset: 4px;
}
`;

export default function Clavija({ linea, centro, ocupacion, pilotos, lampara, alActivar }: Props) {
  const nPilotos = Math.max(0, Math.min(pilotos ?? ocupacion, MAX_PILOTOS));
  const etiqueta = `${linea.nombre}, ${ocupacion} ${ocupacion === 1 ? "abonado" : "abonados"}`;
  const paso = 12;
  const x0 = centro.x - ((MAX_PILOTOS - 1) * paso) / 2;

  return (
    <g
      className="clavija"
      role="button"
      tabIndex={0}
      aria-label={etiqueta}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") {
          e.preventDefault();
          alActivar(linea.id);
        }
      }}
      onDoubleClick={() => alActivar(linea.id)}
    >
      <style>{ESTILOS}</style>
      {/* De arriba abajo: nombre, ocupación, lámpara, pilotos, zócalo */}
      <text x={centro.x} y={centro.y - 88} textAnchor="middle" fill="var(--color-laton)" fontFamily="var(--fuente-placa)" fontSize={14}>
        {linea.nombre}
      </text>
      <text x={centro.x} y={centro.y - 70} textAnchor="middle" fill="var(--color-laton)" fontFamily="var(--fuente-placa)" fontSize={11}>
        {`${ocupacion} ${ocupacion === 1 ? "abonado" : "abonados"}`}
      </text>
      <Lampara estado={lampara} x={centro.x} y={centro.y - 46} />
      <g aria-hidden="true">
        {Array.from({ length: MAX_PILOTOS }, (_, i) => (
          <circle
            key={i}
            cx={x0 + i * paso}
            cy={centro.y - 26}
            r={3}
            fill={i < nPilotos ? "var(--color-ambar)" : "var(--color-nogal)"}
            stroke="var(--color-laton)"
            strokeWidth={0.8}
          />
        ))}
      </g>
      <circle cx={centro.x} cy={centro.y} r={14} fill="#000" stroke="var(--color-laton)" strokeWidth={3} />
    </g>
  );
}
