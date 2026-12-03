"use client";
import { useEffect, useRef, type KeyboardEvent } from "react";
import type { Linea, LineaId, Punto } from "@/lib/tipos";
import { tonoDeColor } from "./Cable";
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
  /** Color del cable de cada abonado de los pilotos encendidos (coloresDePilotos). `null` = sin color. */
  coloresPilotos?: (string | null)[];
  lampara: EstadoLampara;
  /** Parpadeo de «comunica» tras un enchufe fallido en esta línea. */
  comunica?: boolean;
  /** El cable propio está enchufado aquí. */
  enchufada?: boolean;
  alActivar: (lineaId: LineaId) => void; // Enter, Espacio o doble clic: enchufar el cable propio
  alEscape?: () => void; // Escape: desenchufar el cable propio
  /** El foco de teclado entra (true) o sale (false) de la toma: abre o cierra la ficha de su lámpara. */
  alFocoTeclado?: (lineaId: LineaId, foco: boolean) => void;
  /** Id de la ficha de abonados abierta para esta línea (aria-describedby). */
  descritaPor?: string;
}

const MAX_PILOTOS = 4;
const RADIO_TOQUE = 26; // zona de clic y doble clic sobre la toma

export function etiquetaClavija(nombre: string, ocupacion: number): string {
  return `${nombre}, ${ocupacion} ${ocupacion === 1 ? "member" : "members"}`;
}

/**
 * Puesto de una línea: ocupación, lámpara, pilotos y toma con número. La placa con el nombre la dibuja la
 * Rejilla por encima del cable. El anillo de foco es de latón claro y sustituye al contorno del navegador.
 */
export default function Clavija({
  linea,
  centro,
  ocupacion,
  coloresPilotos,
  lampara,
  comunica = false,
  enchufada = false,
  alActivar,
  alEscape,
  alFocoTeclado,
  descritaPor,
}: Props) {
  const colores = coloresPilotos ?? Array.from({ length: Math.min(ocupacion, MAX_PILOTOS) }, () => null);
  const tonos = colores.slice(0, MAX_PILOTOS).map((c) => (c ? tonoDeColor(c) : null));
  const { foco, alFoco, alPerderFoco } = useFocoVisible();
  const avisar = useRef(alFocoTeclado);
  avisar.current = alFocoTeclado;
  const previo = useRef(false);
  useEffect(() => {
    if (previo.current === foco) return;
    previo.current = foco;
    avisar.current?.(linea.id, foco);
  }, [foco, linea.id]);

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
      aria-describedby={descritaPor}
      onKeyDown={alTeclear}
      onDoubleClick={() => alActivar(linea.id)}
      onFocus={alFoco}
      onBlur={alPerderFoco}
      data-linea={linea.id}
    >
      <Ocupacion centro={centro} ocupacion={ocupacion} hablando={lampara === "hablando"} />
      <Lampara estado={lampara} comunica={comunica} x={centro.x} y={centro.y + PUESTO.lampara} />
      <PilotoAbonado tonos={tonos} maximo={MAX_PILOTOS} x={centro.x} y={centro.y + PUESTO.pilotos} />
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
