import { NextResponse } from "next/server";
import { LINEAS } from "@/config/lineas";
import { configLiveKit, crearClienteSalas } from "@/lib/salas";
import type { Abonado, EstadoTablero } from "@/lib/tipos";

export const dynamic = "force-dynamic";

// Red de seguridad: el cliente consulta cada 5 s para corregir mensajes perdidos.
export async function GET() {
  const cfg = configLiveKit();
  if (!cfg) return NextResponse.json({ error: "Servidor sin configurar" }, { status: 500 });

  const cliente = crearClienteSalas(cfg);
  // Las 6 consultas en paralelo. Una sala que no existe (nadie dentro) cuenta como vacía.
  const porLinea = await Promise.all(
    LINEAS.map(async (linea) => {
      const participantes = await cliente.listParticipants(linea.sala).catch(() => []);
      // Orden de llegada, para que los pilotos salgan en el mismo orden en todos los navegadores.
      const ordenados = [...participantes].sort((a, b) => Number(a.joinedAt - b.joinedAt));
      const abonados: Abonado[] = ordenados.map((p) => ({
        identity: p.identity,
        nombre: p.name || p.identity,
        colorCable: p.attributes?.colorCable ?? "",
        lineaActual: linea.id,
        hablando: false, // listParticipants no lo da; llega por el mensaje "hablando"
        silenciado: false,
      }));
      return [linea.id, { abonados, alguienHabla: false }] as const;
    }),
  );
  const tablero: EstadoTablero = { lineas: Object.fromEntries(porLinea) };
  return NextResponse.json({ tablero }, { headers: { "Cache-Control": "no-store" } });
}
