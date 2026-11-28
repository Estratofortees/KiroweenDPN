"use client";

import { useEffect, useRef, useState } from "react";
import { LINEAS, COLORES_CABLE } from "@/config/lineas";
import { clavijaCercana, crearCuerda, pasoCuerda, type Cuerda } from "@/lib/cuerda";
import type { Punto } from "@/lib/tipos";
import Cable from "./Cable";
import Clavija from "./Clavija";

const ANCHO = 1280;
const ALTO = 720;
const REPISA: Punto = { x: ANCHO / 2, y: ALTO - 40 };

function centroClavija(fila: number, columna: number): Punto {
  return { x: 240 + columna * 400, y: 160 + fila * 200 };
}

export default function Tablero({ nombre }: { nombre: string }) {
  const [extremo, setExtremo] = useState<Punto>(REPISA);
  const [arrastrando, setArrastrando] = useState(false);
  const [lineaActual, setLineaActual] = useState<string | null>(null);
  const [puntos, setPuntos] = useState<Punto[]>(() => crearCuerda(REPISA, REPISA).puntos);
  const cuerda = useRef<Cuerda>(crearCuerda(REPISA, REPISA));
  const objetivo = useRef<Punto>(REPISA);

  const clavijas = LINEAS.map((l) => ({ id: l.id, centro: centroClavija(l.posicion.fila, l.posicion.columna) }));

  // Bucle de simulación.
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      pasoCuerda(cuerda.current, REPISA, objetivo.current);
      setPuntos(cuerda.current.puntos.map((p) => ({ ...p })));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  function aPunto(e: React.PointerEvent<SVGSVGElement>): Punto {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * ANCHO, y: ((e.clientY - r.top) / r.height) * ALTO };
  }

  function soltar() {
    setArrastrando(false);
    const id = clavijaCercana(objetivo.current, clavijas);
    if (id) {
      const c = clavijas.find((x) => x.id === id)!.centro;
      objetivo.current = c; // encaja
      setExtremo(c);
      setLineaActual(id);
      // TODO(voz-y-presencia): entrarParty + publicar mensaje "enchufar"
    } else {
      objetivo.current = REPISA; // vuelve a la repisa
      setExtremo(REPISA);
      setLineaActual(null);
      // TODO(voz-y-presencia): salirParty + publicar "desenchufar" si estaba dentro
    }
  }

  return (
    <svg
      viewBox={`0 0 ${ANCHO} ${ALTO}`}
      style={{ width: "100%", maxWidth: ANCHO, touchAction: "none" }}
      onPointerMove={(e) => {
        if (!arrastrando) return;
        const p = aPunto(e);
        objetivo.current = p;
        setExtremo(p);
      }}
      onPointerUp={() => arrastrando && soltar()}
    >
      <title>{`Centralita de ${nombre}`}</title>
      {LINEAS.map((l) => (
        <Clavija
          key={l.id}
          linea={l}
          centro={centroClavija(l.posicion.fila, l.posicion.columna)}
          ocupacion={l.id === lineaActual ? 1 : 0}
          lampara={l.id === lineaActual ? "encendida" : "apagada"}
          alActivar={(id) => {
            setLineaActual(id);
            objetivo.current = clavijas.find((c) => c.id === id)!.centro;
          }}
        />
      ))}
      <Cable puntos={puntos} color={COLORES_CABLE[0]} />
      <circle
        cx={extremo.x}
        cy={extremo.y}
        r={10}
        fill="var(--color-laton)"
        style={{ cursor: "grab" }}
        onPointerDown={() => setArrastrando(true)}
      />
    </svg>
  );
}
