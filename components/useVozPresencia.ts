"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Room } from "livekit-client";
import { COLORES_CABLE, LINEAS } from "@/config/lineas";
import { aplicarMensaje } from "@/lib/centralita";
import { crearLimitador, decidirEnvio } from "@/lib/hablando";
import {
  conectarCentralita,
  entrarParty,
  publicar,
  publicarA,
  salirParty,
  type DatosAbonado,
} from "@/lib/party";
import {
  completarAbonados,
  estadoVacio,
  marcarHablantes,
  mismoEstado,
  quitarAbonado,
  reconciliar,
  type Directorio,
} from "@/lib/presencia";
import { crearSesionVoz, type EventoSesion, type SesionVoz } from "@/lib/sesionVoz";
import type { EstadoTablero, EventosTablero, LineaId, MensajeCentralita, ResultadoEnchufe } from "@/lib/tipos";

// Pegamento React entre el Tablero y LiveKit: mantiene el EstadoTablero de todas las líneas
// (sala centralita + sondeo de /api/tablero) y entra o sale de la party al enchufar o desenchufar.

export interface VozPresencia {
  estado: EstadoTablero;
  eventos: Pick<EventosTablero, "onEnchufar" | "onDesenchufar">;
  /** Llamar desde un gesto (pointerdown en el tablero) por si el navegador bloqueó el audio. */
  desbloquearAudio(): void;
}

const SONDEO_MS = 5000;
const REINTENTO_CENTRALITA_MS = 15000;
const GRACIA_MS = 4000; // un mensaje reciente manda sobre la instantánea durante este tiempo
const IDS_LINEA = new Set(LINEAS.map((l) => l.id));

export function useVozPresencia(datos: DatosAbonado | null): VozPresencia {
  const [estado, setEstado] = useState<EstadoTablero>(() => estadoVacio(LINEAS));
  const estadoRef = useRef(estado);
  const sesionRef = useRef<SesionVoz | null>(null);
  const partyRef = useRef<Room | null>(null);
  const necesitaGesto = useRef(false);

  const identity = datos?.identity ?? null;
  const nombre = datos?.nombre ?? "";
  const colorCable = datos?.colorCable ?? "";

  useEffect(() => {
    if (!identity) return;
    const yoDatos: DatosAbonado = { identity, nombre, colorCable };
    let vivo = true;
    let centralita: Room | null = null;
    let directorio: Directorio = {};
    const recientes: Record<string, number> = {};
    let limitador = crearLimitador();
    let temporizadorHablando: ReturnType<typeof setTimeout> | null = null;
    let reintento: ReturnType<typeof setTimeout> | null = null;

    /** Aplica un cambio al estado y solo repinta si el contenido cambia. */
    const actualizar = (cambio: (e: EstadoTablero) => EstadoTablero) => {
      if (!vivo) return;
      const nuevo = completarAbonados(cambio(estadoRef.current), directorio, COLORES_CABLE);
      if (mismoEstado(nuevo, estadoRef.current)) return;
      estadoRef.current = nuevo;
      setEstado(nuevo);
    };

    const enviar = (m: MensajeCentralita) => {
      if (centralita) publicar(centralita, m).catch(() => undefined); // el sondeo corrige lo que se pierda
    };

    /** Propio: aplicar en local (DataReceived no entrega los mensajes propios) y anunciar. */
    const anunciar = (m: MensajeCentralita) => {
      actualizar((e) => aplicarMensaje(e, m));
      enviar(m);
    };

    // --- Quién habla: solo cambios, como mucho uno cada 250 ms ---
    const enviarHablando = (valor: boolean, linea: LineaId) => {
      const r = decidirEnvio(limitador, valor, Date.now());
      limitador = r.limitador;
      if (r.enviar) enviar({ tipo: "hablando", abonado: identity, linea, hablando: valor });
      if (temporizadorHablando) clearTimeout(temporizadorHablando);
      temporizadorHablando = null;
      if (r.reintentarEn !== null) {
        temporizadorHablando = setTimeout(() => {
          const pendiente = limitador.pendiente;
          if (pendiente !== null) enviarHablando(pendiente, linea);
        }, r.reintentarEn);
      }
    };

    // --- Sesión de voz ---
    const alEvento = (e: EventoSesion) => {
      if (e.tipo === "conectado") {
        anunciar({ tipo: "enchufar", abonado: identity, linea: e.linea });
      } else {
        limitador = crearLimitador();
        anunciar({ tipo: "desenchufar", abonado: identity, linea: e.linea });
      }
    };

    const sesion = crearSesionVoz(
      LINEAS,
      {
        conectar: async (linea) => {
          const room = await entrarParty(linea.sala, yoDatos, linea.capacidad, {
            alCambiarHablantes: (ids) => {
              actualizar((e) => marcarHablantes(e, linea.id, ids));
              enviarHablando(ids.includes(identity), linea.id);
            },
            alCortarse: () => {
              if (partyRef.current === room) partyRef.current = null;
              sesion.cortada();
            },
            alNecesitarGesto: () => {
              necesitaGesto.current = true;
            },
          });
          partyRef.current = room;
          return {
            salir: async () => {
              if (partyRef.current === room) partyRef.current = null;
              await salirParty(room);
            },
          };
        },
      },
      alEvento,
    );
    sesionRef.current = sesion;

    // --- Sala centralita (datos) ---
    const conectar = async () => {
      try {
        const room = await conectarCentralita(yoDatos, {
          alMensaje: (m, remitente) => {
            if (m.tipo !== "enchufar" && m.tipo !== "desenchufar" && m.tipo !== "hablando") return;
            // Cada abonado solo habla por sí mismo, y solo de líneas que existen.
            if (m.abonado === identity || (remitente && remitente !== m.abonado) || !IDS_LINEA.has(m.linea)) return;
            recientes[m.abonado] = Date.now();
            actualizar((e) => aplicarMensaje(e, m));
          },
          alCambiarDirectorio: (dir) => {
            directorio = dir;
            actualizar((e) => e);
          },
          alEntrarParticipante: (id) => {
            // Quien acaba de entrar ve al momento dónde estoy, sin esperar al sondeo.
            const linea = sesion.lineaActual();
            if (linea && centralita) {
              publicarA(centralita, { tipo: "enchufar", abonado: identity, linea }, id).catch(() => undefined);
            }
          },
          alSalirParticipante: (id) => actualizar((e) => quitarAbonado(e, id)),
        });
        if (!vivo) {
          await room.disconnect();
          return;
        }
        centralita = room;
        room.on("disconnected", () => {
          if (centralita === room) centralita = null;
          if (vivo) reintento = setTimeout(conectar, REINTENTO_CENTRALITA_MS);
        });
      } catch {
        // Sin centralita la voz sigue funcionando y el sondeo mantiene el tablero al día.
        if (vivo) reintento = setTimeout(conectar, REINTENTO_CENTRALITA_MS);
      }
    };
    void conectar();

    // --- Sondeo de /api/tablero (red de seguridad) ---
    const sondear = async () => {
      try {
        const r = await fetch("/api/tablero", { cache: "no-store" });
        if (!r.ok) return;
        const { tablero } = (await r.json()) as { tablero: EstadoTablero };
        actualizar((local) =>
          reconciliar({
            local,
            instantanea: tablero,
            yo: { identity, linea: sesion.lineaActual(), nombre, colorCable },
            recientes,
            ahora: Date.now(),
            graciaMs: GRACIA_MS,
          }),
        );
      } catch {
        /* sin red: se reintenta en el siguiente ciclo */
      }
    };
    void sondear();
    const sondeo = setInterval(sondear, SONDEO_MS);

    // --- Cierre: las dos salas gastan minutos aunque no haya nadie hablando ---
    const cerrarTodo = () => {
      void sesion.cerrar();
      void centralita?.disconnect();
    };
    window.addEventListener("beforeunload", cerrarTodo);

    return () => {
      vivo = false;
      window.removeEventListener("beforeunload", cerrarTodo);
      clearInterval(sondeo);
      if (reintento) clearTimeout(reintento);
      if (temporizadorHablando) clearTimeout(temporizadorHablando);
      cerrarTodo();
      centralita = null;
      if (sesionRef.current === sesion) sesionRef.current = null;
    };
  }, [identity, nombre, colorCable]);

  const onEnchufar = useCallback((linea: LineaId): Promise<ResultadoEnchufe> => {
    const sesion = sesionRef.current;
    return sesion ? sesion.enchufar(linea) : Promise.resolve({ ok: false, motivo: "conexion" });
  }, []);

  const onDesenchufar = useCallback(() => {
    void sesionRef.current?.desenchufar();
  }, []);

  const desbloquearAudio = useCallback(() => {
    if (!necesitaGesto.current) return;
    const room = partyRef.current;
    if (!room) return;
    room
      .startAudio()
      .then(() => {
        if (room.canPlaybackAudio) necesitaGesto.current = false;
      })
      .catch(() => undefined);
  }, []);

  const eventos = useMemo(() => ({ onEnchufar, onDesenchufar }), [onEnchufar, onDesenchufar]);
  return { estado, eventos, desbloquearAudio };
}
