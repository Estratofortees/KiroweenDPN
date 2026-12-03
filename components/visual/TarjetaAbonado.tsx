import Image from "next/image";
import type { FormEvent, ReactNode } from "react";
import useEscala from "../useEscala";
import SoporteTarjeta from "./SoporteTarjeta";
import TarjetaPapel from "./TarjetaPapel";
interface Props {
  valor: string;
  onChange: (valor: string) => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  /** Fila de color (disparador y desplegable), colocada en (444, 458). */
  selectorColor: ReactNode;
  maxLength?: number;
  /** Número de abonado de la tarjeta ("03"), o null mientras se asigna. */
  numero: string | null;
}
/**
 * Pantalla 1: escenario fijo de 1280×800 escalado a la ventana. La placa y el rótulo
 * están en fondos/tarjeta-centro.webp (la madera es el ambiente de .escena-tarjeta); el soporte de nogal y
 * la tarjeta de papel se dibujan encima en código, y sobre ellos van el campo, la fila de color y el
 * botón, en coordenadas del escenario. La lógica está en components/TarjetaAbonado.
 */
export default function TarjetaAbonado({ valor, onChange, onSubmit, selectorColor, maxLength = 30, numero }: Props) {
  const escala = useEscala(1280, 800);
  return (
    <div
      className="tarjeta-escenario"
      style={{ transform: `translate(-50%, -50%) scale(${escala ?? 1})`, opacity: escala === null ? 0 : 1 }}
    >
      <Image className="tarjeta-fondo" src="/figma/fondos/tarjeta-centro.webp" width={1280} height={800} alt="" priority unoptimized draggable={false} />
      {/* Soporte y tarjeta van dibujados en código encima del fondo; el campo, la fila de color y el botón, encima de la tarjeta. */}
      <SoporteTarjeta />
      <TarjetaPapel variante="completa" numero={numero} />
      <form onSubmit={onSubmit}>
        <h1 className="solo-lectores">Tarjeta de abonado</h1>
        <label htmlFor="nombre-abonado" className="solo-lectores">
          Nombre del abonado
        </label>
        <input
          id="nombre-abonado"
          className="tarjeta-campo"
          value={valor}
          onChange={(e) => onChange(e.target.value)}
          maxLength={maxLength}
          autoFocus
          autoComplete="off"
        />
        <Image className="tarjeta-boton-imagen" src="/figma/boton/recibir-cable.webp" width={416} height={72} alt="" unoptimized draggable={false} />
        <button type="submit" className="tarjeta-boton" aria-label="Recibir mi cable" />
        {/* Después del botón: el desplegable se abre encima de él. */}
        {selectorColor}
      </form>
    </div>
  );
}
