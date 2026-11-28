"use client";

import { useState } from "react";
import Tablero from "@/components/Tablero";
import TarjetaAbonado from "@/components/TarjetaAbonado";

export default function Page() {
  const [nombre, setNombre] = useState<string | null>(null);
  if (!nombre) return <TarjetaAbonado alConfirmar={setNombre} />;
  return <Tablero nombre={nombre} />;
}
