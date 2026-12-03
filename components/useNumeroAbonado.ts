"use client";
import { useEffect, useRef, useState } from "react";
import { almacenDeSesion } from "@/lib/primerEnchufe";
import {
  elegirNumero,
  guardarNumero,
  leerNumeroGuardado,
  limpiarNumeros,
  resolverNumero,
  type MapaNumeros,
  type NumeroAbonado,
} from "@/lib/numeroAbonado";

/** Si /api/tablero no responde en este tiempo, se elige sin saber quién está conectado. */
const ESPERA_PRESENCIA_MS = 1500;

/** Números en uso según /api/tablero, o null si no se pudo saber. */
async function numerosEnUso(): Promise<MapaNumeros | null> {
  const control = new AbortController();
  const limite = setTimeout(() => control.abort(), ESPERA_PRESENCIA_MS);
  try {
    const r = await fetch("/api/tablero", { cache: "no-store", signal: control.signal });
    if (!r.ok) return null;
    const { numeros } = (await r.json()) as { numeros?: unknown };
    return limpiarNumeros(numeros);
  } catch {
    return null;
  } finally {
    clearTimeout(limite);
  }
}

/**
 * Número de abonado de la sesión. Se guarda en sessionStorage (se mantiene al recargar la pestaña) y no
 * cambia entre renders. Si no hay, se elige al entrar entre los libres. Después, cada vez que llegan los
 * números de los demás (`numeros`), se resuelve una posible colisión: cambia el que entró más tarde.
 * Es null hasta que se sabe (solo en el primer instante, en el cliente).
 */
export default function useNumeroAbonado(abonadoId: string, numeros: MapaNumeros): NumeroAbonado | null {
  const [numero, setNumero] = useState<NumeroAbonado | null>(null);
  const numeroRef = useRef(numero);
  numeroRef.current = numero;

  useEffect(() => {
    let vivo = true;
    const guardado = leerNumeroGuardado(almacenDeSesion());
    if (guardado) {
      setNumero(guardado);
      return;
    }
    void numerosEnUso().then((enUso) => {
      if (!vivo) return;
      const otros = Object.entries(enUso ?? {}).filter(([id]) => id !== abonadoId);
      const nuevo = { numero: elegirNumero(otros.map(([, o]) => o.numero), otros.length), desde: Date.now() };
      guardarNumero(almacenDeSesion(), nuevo);
      setNumero(nuevo);
    });
    return () => {
      vivo = false;
    };
  }, [abonadoId]);

  useEffect(() => {
    const actual = numeroRef.current;
    if (!actual) return;
    const r = resolverNumero({ identity: abonadoId, ...actual }, numeros);
    if (r.numero === actual.numero) return;
    guardarNumero(almacenDeSesion(), r);
    setNumero(r);
  }, [abonadoId, numeros]);

  return numero;
}
