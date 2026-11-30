"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { crearMotorSonido, type MotorSonido } from "@/lib/sonidoMotor";
import { sonidosPorCambio } from "@/lib/sonidoEventos";
import type { EstadoTablero, EventosTablero } from "@/lib/tipos";

type TipoSonido = Parameters<EventosTablero["onSonido"]>[0];

interface ContextoSonido {
  /** Se conecta a `onSonido` del Tablero. */
  reproducir: EventosTablero["onSonido"];
  ambienteActivo: boolean;
  alternarAmbiente: () => void;
}

const Contexto = createContext<ContextoSonido>({
  reproducir: () => undefined,
  ambienteActivo: true,
  alternarAmbiente: () => undefined,
});

export const useSonido = () => useContext(Contexto);

interface Props {
  children: ReactNode;
  /** Último EstadoTablero recibido; de su diferencia salen `conexion` y `timbre`. */
  estado?: EstadoTablero | null;
  miIdentity?: string | null;
}

/** Único lugar que reproduce audio. Los componentes solo llaman a `onSonido`. */
export default function ProveedorSonido({ children, estado = null, miIdentity = null }: Props) {
  const motor = useRef<MotorSonido | null>(null);
  const anterior = useRef<EstadoTablero | null>(null);
  const [ambienteActivo, setAmbienteActivo] = useState(true);

  useEffect(() => {
    const m = crearMotorSonido();
    motor.current = m;
    void m.precargar();
    const gesto = () => m.primerGesto();
    window.addEventListener("pointerdown", gesto, { once: true });
    window.addEventListener("keydown", gesto, { once: true });
    return () => {
      window.removeEventListener("pointerdown", gesto);
      window.removeEventListener("keydown", gesto);
      m.fijarAmbiente(false);
      motor.current = null;
    };
  }, []);

  useEffect(() => {
    if (!estado) return;
    if (miIdentity) {
      for (const s of sonidosPorCambio(anterior.current, estado, miIdentity)) motor.current?.reproducir(s);
    }
    anterior.current = estado;
  }, [estado, miIdentity]);

  const reproducir = useCallback((tipo: TipoSonido) => {
    motor.current?.reproducir(tipo);
  }, []);

  const alternarAmbiente = useCallback(() => {
    setAmbienteActivo((previo) => {
      motor.current?.fijarAmbiente(!previo);
      return !previo;
    });
  }, []);

  const valor = useMemo(
    () => ({ reproducir, ambienteActivo, alternarAmbiente }),
    [reproducir, ambienteActivo, alternarAmbiente],
  );
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}
