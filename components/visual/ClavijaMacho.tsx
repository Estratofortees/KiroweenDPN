import { useId } from "react";

/** clavija-macho.png en el escenario (40×84): punta y final del muelle dentro de la imagen. */
export const MACHO = { ancho: 40, alto: 84, punta: { x: 20, y: 12 }, muelle: { x: 20, y: 69 } } as const;

interface Props {
  /** Punta de la clavija (vista lateral) o centro del casquillo (vista frontal). */
  x: number;
  y: number;
  /** De lado (imagen, en la repisa o colgando de la mano) o de frente (dibujada en código). */
  vista: "lateral" | "frontal";
  /** Se está arrastrando: la sombra de la vista frontal se separa más. */
  arrastrando?: boolean;
}

/** Halo de ayuda: círculo de 76 px con la esquina en (774, 568). */
const HALO = { cx: 812, cy: 606, r: 38 } as const;

/**
 * Halo ámbar de la clavija en la repisa. Solo se pasa hasta el primer enchufe de la sesión; `visible`
 * baja a false al coger el cable y el halo se apaga con el fundido de .ayuda-brillo (400 ms).
 */
export function HaloAyuda({ visible }: { visible: boolean }) {
  const id = `macho-halo-${useId().replace(/:/g, "")}`;
  return (
    <g aria-hidden="true" pointerEvents="none" className="ayuda-brillo" data-visible={visible || undefined}>
      <defs>
        <radialGradient id={id} cx="50%" cy="50%" r="50%">
          <stop offset="0.3" style={{ stopColor: "var(--luz-halo)" }} />
          <stop offset="1" style={{ stopColor: "var(--luz-ambar)", stopOpacity: 0 }} />
        </radialGradient>
      </defs>
      <circle cx={HALO.cx} cy={HALO.cy} r={HALO.r} fill={`url(#${id})`} />
    </g>
  );
}

/**
 * Clavija macho del cable propio. De lado es clavija-macho.png (sin cordón: el cable empalma al
 * final del muelle); de frente es un casquillo redondo en código. Solo aspecto.
 */
export default function ClavijaMacho({ x, y, vista, arrastrando = false }: Props) {
  const uid = useId().replace(/:/g, "");
  const laton = `macho-laton-${uid}`;
  const sombra = arrastrando ? "translate(6 12)" : "translate(2 4)";
  return (
    <g aria-hidden="true" pointerEvents="none" data-vista={vista}>
      <defs>
        <linearGradient id={laton} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" style={{ stopColor: "var(--laton-brillo)" }} />
          <stop offset="0.45" style={{ stopColor: "var(--laton-claro)" }} />
          <stop offset="1" style={{ stopColor: "var(--laton-oscuro)" }} />
        </linearGradient>
      </defs>
      {vista === "lateral" ? (
        <image
          href="/figma/clavija-macho.webp"
          x={x - MACHO.punta.x}
          y={y - MACHO.punta.y}
          width={MACHO.ancho}
          height={MACHO.alto}
        />
      ) : (
        <g transform={`translate(${x} ${y})`}>
          {/* Visto de frente: casquillo redondo con anillo negro */}
          <circle r={11} fill="var(--tinta)" opacity={0.45} transform={sombra} />
          <circle r={11} fill="var(--tinta)" />
          <circle r={8.5} fill={`url(#${laton})`} stroke="var(--laton-borde)" strokeWidth={0.6} />
          <circle r={2.6} fill="var(--tinta-laton)" />
          <circle cx={-2.5} cy={-3} r={1.6} fill="var(--laton-brillo)" opacity={0.7} />
        </g>
      )}
    </g>
  );
}
