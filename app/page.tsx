"use client";
import { useState } from "react";
import { LINEAS } from "@/config/lineas";
import ProveedorSonido, { useSonido } from "@/components/ProveedorSonido";
import Tablero from "@/components/Tablero";
import TarjetaAbonado from "@/components/TarjetaAbonado";
import type { EstadoTablero } from "@/lib/tipos";

function estadoVacio(): EstadoTablero {
  return { lineas: Object.fromEntries(LINEAS.map((l) => [l.id, { abonados: [], alguienHabla: false }])) };
}

function nuevaIdentity(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `abonado-${Math.random().toString(36).slice(2)}`;
}

/** Escena con el Tablero. Los eventos de voz los conectará voz-y-presencia; aquí solo el sonido. */
function Escena({ nombre, estado, abonadoId }: { nombre: string; estado: EstadoTablero; abonadoId: string }) {
  const { reproducir } = useSonido();
  return (
    <main className="escena">
      <Tablero nombre={nombre} estado={estado} abonadoId={abonadoId} eventos={{ onSonido: reproducir }} />
    </main>
  );
}

export default function Page() {
  const [nombre, setNombre] = useState<string | null>(null);
  // TODO(voz-y-presencia): sustituir por el EstadoTablero que llega de la sala "centralita".
  const [estado] = useState<EstadoTablero>(estadoVacio);
  const [abonadoId] = useState(nuevaIdentity);

  return (
    <ProveedorSonido estado={estado} miIdentity={abonadoId}>
      {nombre ? (
        <Escena nombre={nombre} estado={estado} abonadoId={abonadoId} />
      ) : (
        <main className="escena-tarjeta">
          <TarjetaAbonado alConfirmar={setNombre} />
        </main>
      )}
    </ProveedorSonido>
  );
}
