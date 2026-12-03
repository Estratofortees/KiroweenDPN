import { formatearNumero, type FilaFicha } from "@/lib/numeroAbonado";
import type { Punto } from "@/lib/tipos";

/** Medidas de la ficha en el escenario. La altura es la máxima (4 abonados); el papel se ajusta al texto. */
export const FICHA = { ancho: 150, alto: 120, separacion: 24, subida: 22 } as const;

interface Props {
  /** Id del elemento, para el aria-describedby de la clavija. */
  id: string;
  /** Centro de la lámpara. */
  lampara: Punto;
  /** A qué lado de la lámpara se abre: a la izquierda en la última columna, para no salirse del panel. */
  lado: "derecha" | "izquierda";
  filas: FilaFicha[];
}

function textoTotal(n: number): string {
  if (n === 0) return "Línea libre";
  return n === 1 ? "1 abonado" : `${n} abonados`;
}

/**
 * Ficha de papel con los abonados de una línea, anclada junto a su lámpara. Solo aspecto: cuándo se abre
 * lo decide el Tablero. No recibe eventos, así que no estorba al arrastrar el cable.
 */
export default function FichaAbonados({ id, lampara, lado, filas }: Props) {
  const x = lado === "derecha" ? lampara.x + FICHA.separacion : lampara.x - FICHA.separacion - FICHA.ancho;
  const y = lampara.y - FICHA.subida;
  return (
    <foreignObject x={x} y={y} width={FICHA.ancho} height={FICHA.alto} pointerEvents="none">
      <div id={id} className="ficha-abonados" data-lado={lado} role="region" aria-label="Abonados de la línea" aria-live="polite">
        <p className="ficha-total">{textoTotal(filas.length)}</p>
        {filas.length > 0 && (
          <ul className="ficha-lista">
            {filas.map((f) => (
              <li key={f.identity} className="ficha-fila" data-propia={f.propia || undefined}>
                <span className="ficha-numero">{`Nº ${f.numero === null ? "··" : formatearNumero(f.numero)}`}</span>
                <span className="ficha-nombre">{f.nombre}</span>
                {f.propia && <span className="ficha-tu">(tú)</span>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </foreignObject>
  );
}
