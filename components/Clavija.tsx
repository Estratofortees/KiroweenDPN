"use client";
import type { KeyboardEvent } from "react";
import type { Linea, LineaId, Punto } from "@/lib/tipos";
import Lampara, { type EstadoLampara } from "./Lampara";
import useFocoVisible from "./useFocoVisible";
import ClavijaVisual from "./visual/Clavija";
import Ocupacion from "./visual/Ocupacion";
import PilotoAbonado from "./visual/PilotoAbonado";
import { PUESTO } from "./visual/geometriaPuesto";

interface Props {
  linea: Linea;
  centro: Punto;
  ocupacion: number;
  pilotos?: number; // min(ocupacion, 4); si se omite se deriva de ocupacion
  lampara: EstadoLampara;
  /** El cable propio está enchufado aquí. */
  enchufada?: boolean;
  alActivar: (lineaId: LineaId) => void; // Enter, Espacio o doble clic: enchufar el cable propio
  alEscape?: () => void; // Escape: desenchufar el cable propio
}

const MAX_PILOTOS = 4;
const RADIO_TOQUE = 26; // zona de clic y doble clic sobre la toma

export function etiquetaClavija(nombre: string, ocupacion: number): string {
  return `${nombre}, ${ocupacion} ${ocupacion === 1 ? "abonado" : "abonados"}`;
}

/**
 * Puesto de una línea: ocupación, lámpara, pilotos y toma con número. La placa con el nombre la dibuja la
 * Rejilla por encima del cable. El anillo de foco es de latón claro y sustituye al contorno del navegador.
 */
export default function Clavija({ linea, centro, ocupacion, pilotos, lampara, enchufada = false, alActivar, alEscape }: Props) {
  const nPilotos = Math.max(0, Math.min(pilotos ?? ocupacion, MAX_PILOTOS));
  const { foco, alFoco, alPerderFoco } = useFocoVisible();

  function alTeclear(e: KeyboardEvent<SVGGElement>) {
    if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") {
      e.preventDefault();
      alActivar(linea.id);
    } else if (e.key === "Escape" && alEscape) {
      e.preventDefault();
      alEscape();
    }
  }

  return (
    <g
      className="clavija"
      role="button"
      tabIndex={0}
      aria-label={etiquetaClavija(linea.nombre, ocupacion)}
      onKeyDown={alTeclear}
      onDoubleClick={() => alActivar(linea.id)}
      onFocus={alFoco}
      onBlur={alPerderFoco}
      data-linea={linea.id}
    >
      <Ocupacion centro={centro} ocupacion={ocupacion} hablando={lampara === "hablando"} />
      <Lampara estado={lampara} x={centro.x} y={centro.y + PUESTO.lampara} />
      <PilotoAbonado cantidad={nPilotos} maximo={MAX_PILOTOS} x={centro.x} y={centro.y + PUESTO.pilotos} />
      <ClavijaVisual
        variante={enchufada ? "enchufada" : foco ? "foco" : "normal"}
        foco={foco}
        x={centro.x}
        y={centro.y}
        numero={linea.id.replace(/^\D+/, "")}
      />
      <circle cx={centro.x} cy={centro.y} r={RADIO_TOQUE} fill="transparent" />
    </g>
  );
}
