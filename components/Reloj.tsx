"use client";
import { useEffect, useState } from "react";
import { RELOJ } from "./visual/geometriaPuesto";
/** Hora fija de la hoja de diseño, usada hasta que el navegador conoce la hora real. */
const HORA_DISENO = { h: 10, m: 10, s: 30 };
function Aguja({ grados, largo, cola, ancho, color }: { grados: number; largo: number; cola: number; ancho: number; color: string }) {
  return <line x1={0} y1={cola} x2={0} y2={-largo} stroke={color} strokeWidth={ancho} strokeLinecap="round" transform={`rotate(${grados})`} />;
}
/** Reloj del tablero: esfera y cristal son imágenes; las agujas se dibujan en código y siguen la hora local. */
export default function Reloj() {
  const [hora, setHora] = useState<{ h: number; m: number; s: number } | null>(null);
  useEffect(() => {
    const leer = () => {
      const d = new Date();
      setHora({ h: d.getHours(), m: d.getMinutes(), s: d.getSeconds() });
    };
    leer();
    const id = setInterval(leer, 1000);
    return () => clearInterval(id);
  }, []);
  const { h, m, s } = hora ?? HORA_DISENO;
  const gradosMinuto = m * 6 + s / 10;
  const gradosHora = (h % 12) * 30 + m / 2;
  return (
    <g aria-hidden="true" pointerEvents="none" data-capa="reloj">
      <image href="/figma/reloj/esfera.webp" x={RELOJ.x} y={RELOJ.y} width={96} height={96} />
      <g transform={`translate(${RELOJ.centroX} ${RELOJ.centroY})`}>
        <Aguja grados={gradosHora} largo={17} cola={4} ancho={2.4} color="#0E1420" />
        <Aguja grados={gradosMinuto} largo={25} cola={4} ancho={1.6} color="#0E1420" />
        <Aguja grados={s * 6} largo={27} cola={7} ancho={0.6} color="#8E2A3A" />
        <circle r={2.2} fill="var(--laton-claro)" stroke="#2E2008" strokeWidth={0.3} />
      </g>
      <image href="/figma/reloj/cristal.webp" x={RELOJ.x} y={RELOJ.y} width={96} height={96} />
    </g>
  );
}
