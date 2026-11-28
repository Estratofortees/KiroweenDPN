"use client";

import { useState, type FormEvent } from "react";

export default function TarjetaAbonado({ alConfirmar }: { alConfirmar: (nombre: string) => void }) {
  const [nombre, setNombre] = useState("");

  function enviar(e: FormEvent) {
    e.preventDefault();
    const limpio = nombre.trim();
    if (limpio) alConfirmar(limpio);
  }

  return (
    <form onSubmit={enviar} style={{ fontFamily: "var(--fuente-tarjeta)", padding: 32 }}>
      <label>
        Nombre del abonado
        <input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={30} autoFocus />
      </label>
      <button type="submit">Confirmar</button>
    </form>
  );
}
