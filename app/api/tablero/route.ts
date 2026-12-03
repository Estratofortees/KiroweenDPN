import { NextResponse } from "next/server";
import { LINEAS } from "@/config/lineas";
import { numeroDeAtributos, type MapaNumeros } from "@/lib/numeroAbonado";
import { configLiveKit, crearClienteSalas } from "@/lib/salas";
import type { Abonado, EstadoTablero } from "@/lib/tipos";

export const dynamic = "force-dynamic";

// Presencia de todo el tablero, leída en el servidor: el navegador no se conecta a ninguna sala
// para pintar el panel (LiveKit cobra por minuto conectado). El cliente consulta cada 2 s.
export async function GET() {
  const cfg = configLiveKit();
  if (!cfg) return NextResponse.json({ error: "Servidor sin configurar" }, { status: 500 });

  const cliente = crearClienteSalas(cfg);
  // Números de abonado (atributos "numero" y "numeroDesde"), aparte del EstadoTablero del contrato.
  const numeros: MapaNumeros = {};
  // Las 6 consultas en paralelo. Una sala que no existe (nadie dentro) cuenta como vacía.
  const porLinea = await Promise.all(
    LINEAS.map(async (linea) => {
      const participantes = await cliente.listParticipants(linea.sala).catch(() => []);
      // Orden de llegada, para que los pilotos salgan en el mismo orden en todos los navegadores.
      const ordenados = [...participantes].sort((a, b) => Number(a.joinedAt - b.joinedAt));
      for (const p of ordenados) {
        const n = numeroDeAtributos(p.attributes);
        if (n) numeros[p.identity] = n;
      }
      const abonados: Abonado[] = ordenados.map((p) => ({
        identity: p.identity,
        nombre: p.name || p.identity,
        colorCable: p.attributes?.colorCable ?? "",
        lineaActual: linea.id,
        hablando: p.attributes?.hablando === "1", // lo publica cada abonado con setAttributes
        silenciado: false,
      }));
      return [linea.id, { abonados, alguienHabla: abonados.some((a) => a.hablando) }] as const;
    }),
  );
  const tablero: EstadoTablero = { lineas: Object.fromEntries(porLinea) };
  return NextResponse.json({ tablero, numeros }, { headers: { "Cache-Control": "no-store" } });
}
