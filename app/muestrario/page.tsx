"use client";

import { useState } from "react";
import { LINEAS } from "@/config/lineas";
import Clavija, { type VarianteClavija } from "@/components/visual/Clavija";
import Lampara from "@/components/visual/Lampara";
import PilotoAbonado from "@/components/visual/PilotoAbonado";
import Rejilla from "@/components/visual/Rejilla";
import { ESCENA, PUESTO } from "@/components/visual/geometriaPuesto";
import type { EstadoLampara } from "@/components/Lampara";

// Página solo para revisar el diseño. No se enlaza desde la página principal.
// Cada columna muestra un estado de cada pieza; las dos filas repiten las tres columnas.
const ESTADOS: { lampara: EstadoLampara; pilotos: number; clavija: VarianteClavija }[] = [
  { lampara: "apagada", pilotos: 0, clavija: "normal" },
  { lampara: "encendida", pilotos: 1, clavija: "foco" },
  { lampara: "hablando", pilotos: 3, clavija: "enchufada" },
];

// Con el botón activo se aplican las mismas reglas que el bloque prefers-reduced-motion de animaciones.css.
const FORZAR_REDUCIDO = `
[data-reducir-movimiento=true] .lampara-halo { animation: none; opacity: 0.8; }
[data-reducir-movimiento=true] .piloto-luz { transition: none; }
[data-reducir-movimiento=true] .clavija-rebote { animation: none; }
[data-reducir-movimiento=true] .macho-clic { animation: none; }
`;

const ESTILO_BOTON = {
  fontFamily: "var(--fuente-texto)",
  fontSize: "var(--texto-cuerpo)",
  color: "var(--tinta-laton)",
  background: "linear-gradient(var(--laton-claro), var(--laton-base))",
  border: "1px solid var(--laton-borde)",
  borderRadius: "var(--radio-pieza)",
  padding: "var(--espacio-2) var(--espacio-4)",
  cursor: "pointer",
} as const;

export default function Muestrario() {
  const [reducido, setReducido] = useState(false);

  return (
    <main
      data-reducir-movimiento={reducido}
      style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", gap: "var(--espacio-4)", padding: "var(--espacio-4)" }}
    >
      <style>{FORZAR_REDUCIDO}</style>
      <style>{`.muestrario-boton:focus-visible { outline: var(--foco-grosor) solid var(--foco-anillo); outline-offset: var(--foco-separacion); }`}</style>

      <button type="button" className="muestrario-boton" style={ESTILO_BOTON} aria-pressed={reducido} onClick={() => setReducido((v) => !v)}>
        {reducido ? "Reducir movimiento: activado" : "Reducir movimiento: desactivado"}
      </button>

      <svg
        viewBox={`0 0 ${ESCENA.ancho} ${ESCENA.alto}`}
        style={{ width: "100%", maxWidth: "var(--ancho-escena)", height: "auto", display: "block" }}
        role="img"
        aria-label="Muestrario de piezas visuales de la Centralita"
      >
        <image href="/figma/fondos/tablero.png" x={0} y={0} width={ESCENA.ancho} height={ESCENA.alto} aria-hidden="true" />
        <Rejilla
          lineas={LINEAS}
          puesto={(linea, centro) => {
            const estado = ESTADOS[linea.columna % ESTADOS.length];
            return (
              <>
                <Lampara estado={estado.lampara} x={centro.x} y={centro.y + PUESTO.lampara} />
                <PilotoAbonado cantidad={estado.pilotos} x={centro.x} y={centro.y + PUESTO.pilotos} />
                <Clavija variante={estado.clavija} x={centro.x} y={centro.y} numero={linea.id.slice(1)} />
                <text
                  x={centro.x}
                  y={centro.y + 44}
                  textAnchor="middle"
                  fill="var(--texto-suave)"
                  style={{ fontFamily: "var(--fuente-texto)", fontSize: "var(--texto-etiqueta)" }}
                >
                  {`${estado.lampara} · ${estado.pilotos} ${estado.pilotos === 1 ? "persona" : "personas"} · ${estado.clavija}`}
                </text>
              </>
            );
          }}
        />
      </svg>
    </main>
  );
}
