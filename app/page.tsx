"use client";
import { useEffect, useMemo, useState } from "react";
import { COLORES_CABLE } from "@/config/lineas";
import ProveedorSonido, { useSonido } from "@/components/ProveedorSonido";
import Tablero from "@/components/Tablero";
import TarjetaAbonado from "@/components/TarjetaAbonado";
import { esperarFondosDelTablero, fondosDelTableroListos } from "@/components/precargaTablero";
import useNumeroAbonado from "@/components/useNumeroAbonado";
import { useVozPresencia, type VozPresencia } from "@/components/useVozPresencia";
import { formatearNumero, type MapaNumeros, type NumeroAbonado } from "@/lib/numeroAbonado";
import type { LineaId, ResultadoEnchufe } from "@/lib/tipos";

const ALFABETO = "abcdefghijklmnopqrstuvwxyz0123456789";
/** Si los fondos del tablero no llegan en este tiempo, se pinta el tablero igualmente. */
const ESPERA_MAXIMA_FONDOS_MS = 1500;

declare global {
  interface Window {
    /**
     * Solo para los tests de Playwright (e2e/): sustituye la voz por un doble y no conecta con LiveKit.
     * Si no existe, que es lo normal, la página usa LiveKit de verdad.
     */
    __centralitaPrueba?: { onEnchufar?: (linea: LineaId) => Promise<ResultadoEnchufe> };
  }
}

function dobleDePrueba() {
  return typeof window !== "undefined" ? window.__centralitaPrueba ?? null : null;
}

/** Identity de sesión: "ab-" y 8 letras minúsculas o dígitos. Solo vive en memoria. */
function nuevaIdentity(): string {
  const bytes = new Uint8Array(8);
  if (typeof crypto !== "undefined" && "getRandomValues" in crypto) crypto.getRandomValues(bytes);
  else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  return "ab-" + Array.from(bytes, (b) => ALFABETO[b % ALFABETO.length]).join("");
}

/** Escena con el Tablero: estado y eventos de voz del hook, sonidos del proveedor. */
function Escena({
  nombre,
  abonadoId,
  colorCable,
  numero,
  voz,
}: {
  nombre: string;
  abonadoId: string;
  colorCable: string;
  numero: NumeroAbonado | null;
  voz: VozPresencia;
}) {
  const { reproducir } = useSonido();
  const eventos = useMemo(() => ({ ...voz.eventos, onSonido: reproducir }), [voz.eventos, reproducir]);
  return (
    // Si el navegador bloqueó el audio de la party, el siguiente gesto en el tablero lo desbloquea.
    <main className="escena" onPointerDown={voz.desbloquearAudio}>
      <Tablero
        nombre={nombre}
        estado={voz.estado}
        abonadoId={abonadoId}
        colorCable={colorCable}
        numero={numero?.numero ?? null}
        numeros={voz.numeros}
        eventos={eventos}
      />
    </main>
  );
}

export default function Page() {
  const [nombre, setNombre] = useState<string | null>(null);
  const [abonadoId] = useState(nuevaIdentity);
  // Color asignado por defecto; la tarjeta lo usa como valor inicial y devuelve el elegido.
  const [colorCable, setColorCable] = useState<string>(COLORES_CABLE[0]);
  const [prueba] = useState(dobleDePrueba);
  // El tablero se pinta en cuanto sus fondos están decodificados (lo normal: se precargan mientras
  // se escribe el nombre). Si aún no lo están, la tarjeta se queda con «Conectando con la centralita…».
  const [fondosListos, setFondosListos] = useState(false);
  useEffect(() => {
    if (!nombre || fondosListos) return;
    let vivo = true;
    const listo = () => vivo && setFondosListos(true);
    const limite = setTimeout(listo, ESPERA_MAXIMA_FONDOS_MS);
    void esperarFondosDelTablero().then(listo);
    return () => {
      vivo = false;
      clearTimeout(limite);
    };
  }, [nombre, fondosListos]);
  // Número de abonado: se asigna al abrir la página y se revisa con los números que trae la presencia.
  const [numerosVistos, setNumerosVistos] = useState<MapaNumeros>({});
  const numero = useNumeroAbonado(abonadoId, numerosVistos);
  const verTablero = nombre !== null && (fondosListos || fondosDelTableroListos());
  // Las conexiones con LiveKit empiezan al confirmar la tarjeta (nunca con el doble de los tests).
  const vozReal = useVozPresencia(nombre && !prueba ? { nombre, identity: abonadoId, colorCable } : null, numero);
  useEffect(() => setNumerosVistos(vozReal.numeros), [vozReal.numeros]);
  const voz = useMemo<VozPresencia>(() => {
    if (!prueba) return vozReal;
    const onEnchufar = prueba.onEnchufar ?? (() => Promise.resolve<ResultadoEnchufe>({ ok: true }));
    return { ...vozReal, eventos: { onEnchufar, onDesenchufar: () => undefined } };
  }, [prueba, vozReal]);

  return (
    <ProveedorSonido estado={voz.estado} miIdentity={abonadoId}>
      {verTablero && nombre ? (
        <Escena nombre={nombre} abonadoId={abonadoId} colorCable={colorCable} numero={numero} voz={voz} />
      ) : (
        <main className="escena-tarjeta">
          <TarjetaAbonado
            colorInicial={colorCable}
            numero={numero ? formatearNumero(numero.numero) : null}
            alConfirmar={(n, c) => {
              setColorCable(c);
              setNombre(n);
            }}
          />
          {nombre && (
            <p className="aviso-conectando" role="status">
              Conectando con la centralita…
            </p>
          )}
        </main>
      )}
    </ProveedorSonido>
  );
}
