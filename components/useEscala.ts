"use client";
import { useEffect, useState } from "react";
/** Factor para que un escenario de `ancho`×`alto` quepa en la ventana. Es null hasta que se conoce la ventana. */
export default function useEscala(ancho: number, alto: number): number | null {
  const [escala, setEscala] = useState<number | null>(null);
  useEffect(() => {
    const calcular = () => setEscala(Math.min(window.innerWidth / ancho, window.innerHeight / alto));
    calcular();
    window.addEventListener("resize", calcular);
    return () => window.removeEventListener("resize", calcular);
  }, [ancho, alto]);
  return escala;
}
