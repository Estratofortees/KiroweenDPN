"use client";
import { useState, type FormEvent } from "react";
import { COLORES_CABLE } from "@/config/lineas";
import VisualTarjeta from "./visual/TarjetaAbonado";

const MAX_NOMBRE = 30;

export default function TarjetaAbonado({
  alConfirmar,
  colorCable = COLORES_CABLE[0],
  nombreColor = "granate",
}: {
  alConfirmar: (nombre: string) => void;
  colorCable?: string;
  nombreColor?: string;
}) {
  const [nombre, setNombre] = useState("");

  function enviar(e: FormEvent) {
    e.preventDefault();
    const limpio = nombre.trim().slice(0, MAX_NOMBRE);
    if (limpio) alConfirmar(limpio);
  }

  return (
    <VisualTarjeta
      valor={nombre}
      onChange={setNombre}
      onSubmit={enviar}
      colorCable={colorCable}
      nombreColor={nombreColor}
      maxLength={MAX_NOMBRE}
    />
  );
}
