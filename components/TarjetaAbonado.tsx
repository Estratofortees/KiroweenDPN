"use client";
import { useState, type FormEvent } from "react";
import { COLORES_CABLE } from "@/config/lineas";
import SelectorColor from "./SelectorColor";
import VisualTarjeta from "./visual/TarjetaAbonado";

const MAX_NOMBRE = 30;

export default function TarjetaAbonado({
  alConfirmar,
  colorInicial = COLORES_CABLE[0],
}: {
  /** Nombre limpio y color de cable elegido (uno de `COLORES_CABLE`). */
  alConfirmar: (nombre: string, colorCable: string) => void;
  /** Color asignado: solo es el valor inicial del selector. */
  colorInicial?: string;
}) {
  const [nombre, setNombre] = useState("");
  const [color, setColor] = useState(colorInicial);
  function enviar(e: FormEvent) {
    e.preventDefault();
    const limpio = nombre.trim().slice(0, MAX_NOMBRE);
    if (limpio) alConfirmar(limpio, color);
  }
  return (
    <VisualTarjeta
      valor={nombre}
      onChange={setNombre}
      onSubmit={enviar}
      selectorColor={<SelectorColor valor={color} onChange={setColor} />}
      maxLength={MAX_NOMBRE}
    />
  );
}
