"use client";
import { useEffect, useState, type FormEvent } from "react";
import { COLORES_CABLE } from "@/config/lineas";
import { precargarTablero, precargarTableroAlTerminarDeCargar } from "./precargaTablero";
import SelectorColor from "./SelectorColor";
import VisualTarjeta from "./visual/TarjetaAbonado";

const MAX_NOMBRE = 30;

export default function TarjetaAbonado({
  alConfirmar,
  colorInicial = COLORES_CABLE[0],
  numero,
}: {
  /** Nombre limpio y color de cable elegido (uno de `COLORES_CABLE`). */
  alConfirmar: (nombre: string, colorCable: string) => void;
  /** Color asignado: solo es el valor inicial del selector. */
  colorInicial?: string;
  /** Número de abonado con dos cifras ("03"), o null mientras se asigna. */
  numero: string | null;
}) {
  const [nombre, setNombre] = useState("");
  const [color, setColor] = useState(colorInicial);
  // Mientras se escribe el nombre, el tablero se descarga en segundo plano.
  useEffect(() => precargarTableroAlTerminarDeCargar(), []);
  function enviar(e: FormEvent) {
    e.preventDefault();
    const limpio = nombre.trim().slice(0, MAX_NOMBRE);
    if (!limpio) return;
    precargarTablero(); // por si se confirma antes de que empezara la precarga
    alConfirmar(limpio, color);
  }
  return (
    <VisualTarjeta
      valor={nombre}
      onChange={setNombre}
      onSubmit={enviar}
      selectorColor={<SelectorColor valor={color} onChange={setColor} />}
      maxLength={MAX_NOMBRE}
      numero={numero}
    />
  );
}
