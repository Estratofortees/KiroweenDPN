"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Room } from "livekit-client";
import { COLORES_CABLE, LINEAS } from "@/config/lineas";
import { aplicarMensaje } from "@/lib/centralita";
import { crearLimitador, decidirEnvio } from "@/lib/hablando";
import {
  alActividad,
  alCambiarOtros,
  COMPROBAR_INACTIVIDAD_MS,
  crearVigilancia,
  motivoCorte,
  type Vigilancia,
} from "@/lib/inactividad";
import { limpiarNumeros, type MapaNumeros, type NumeroAbonado } from "@/lib/numeroAbonado";
import { entrarParty, publicarHablando, publicarNumero, salirParty, type DatosAbonado } from "@/lib/party";
import { completarAbonados, estadoVacio, marcarHablantes, mismoEstado, reconciliar } from "@/lib/presencia";
import { crearSesionVoz, type EventoSesion, type SesionVoz } from "@/lib/sesionVoz";
import type { EstadoTablero, EventosTablero, LineaId, MensajeCentralita, ResultadoEnchufe } from "@/lib/tipos";

// Pegamento React entre el Tablero y LiveKit: mantiene el EstadoTablero de todas las líneas
// y entra o sale de la party al enchufar o desenchufar.
//
// Minutos de LiveKit: la única conexión es la de la party, y solo mientras el cable está enchufado.
// El resto del tablero se lee en el servidor (/api/tablero con listParticipants), sin conectarse.

export interface VozPresencia {
  estado: EstadoTablero;
  eventos: Pick<EventosTablero, "onEnchufar" | "onDesenchufar">;
  /** Números de abonado de quienes están en alguna party (de /api/tablero), por identity. */
  numeros: MapaNumeros;
  /** Llamar desde un gesto (pointerdown en el tablero) por si el navegador bloqueó el audio. */
  desbloquearAudio(): void;
}

const SONDEO_MS = 2000;
const GRACIA_MS = 4000; // un cambio propio reciente manda sobre la instantánea durante este tiempo
const SIN_RECIENTES: Record<string, number> = {};
const SIN_NUMEROS: MapaNumeros = {};

export function useVozPresencia(datos: DatosAbonado | null, numero: NumeroAbonado | null = null): VozPresencia {
  const [estado, setEstado] = useState<EstadoTablero>(() => estadoVacio(LINEAS));
  const [numeros, setNumeros] = useState<MapaNumeros>(SIN_NUMEROS);
  // El número va en una ref: si cambia (colisión), no hay que reconectar; se publica en la party actual.
  const numeroRef = useRef(numero);
  numeroRef.current = numero;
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
    let limitador = crearLimitador();
    let temporizadorHablando: ReturnType<typeof setTimeout> | null = null;
    let vigilancia: Vigilancia | null = null; // solo mientras hay party

    /** Aplica un cambio al estado y solo repinta si el contenido cambia. */
    const actualizar = (cambio: (e: EstadoTablero) => EstadoTablero) => {
      if (!vivo) return;
      const nuevo = completarAbonados(cambio(estadoRef.current), {}, COLORES_CABLE);
      if (mismoEstado(nuevo, estadoRef.current)) return;
      estadoRef.current = nuevo;
      setEstado(nuevo);
    };

    /** Cambio propio: se aplica en local al momento; el sondeo lo confirma. */
    const aplicarPropio = (m: MensajeCentralita) =>
      actualizar((e) => {
        const nuevo = aplicarMensaje(e, m);
        if (m.tipo !== "enchufar") return nuevo;
        // El mensaje solo trae la identity: se rellenan mi nombre y mi color para no mostrar "ab-xxxx".
        const lineas: EstadoTablero["lineas"] = {};
        for (const [id, l] of Object.entries(nuevo.lineas)) {
          lineas[id] = { ...l, abonados: l.abonados.map((a) => (a.identity === identity ? { ...a, nombre, colorCable } : a)) };
        }
        return { lineas };
      });

    // --- Quién habla: solo cambios, como mucho uno cada 250 ms, como atributo de la party ---
    const enviarHablando = (valor: boolean, room: Room) => {
      const r = decidirEnvio(limitador, valor, Date.now());
      limitador = r.limitador;
      if (r.enviar) publicarHablando(room, valor).catch(() => undefined);
      if (temporizadorHablando) clearTimeout(temporizadorHablando);
      temporizadorHablando = null;
      if (r.reintentarEn !== null) {
        temporizadorHablando = setTimeout(() => {
          const pendiente = limitador.pendiente;
          if (pendiente !== null && partyRef.current === room) enviarHablando(pendiente, room);
        }, r.reintentarEn);
      }
    };

    // --- Sondeo de /api/tablero: la presencia de todas las líneas ---
    const sondear = async () => {
      try {
        const r = await fetch("/api/tablero", { cache: "no-store" });
        if (!r.ok || !vivo) return;
        const { tablero, numeros: crudos } = (await r.json()) as { tablero: EstadoTablero; numeros?: unknown };
        if (!vivo) return;
        const nuevos = limpiarNumeros(crudos);
        setNumeros((previos) => (JSON.stringify(previos) === JSON.stringify(nuevos) ? previos : nuevos));
        actualizar((local) =>
          reconciliar({
            local,
            instantanea: tablero,
            yo: { identity, linea: sesion.lineaActual(), nombre, colorCable },
            recientes: SIN_RECIENTES,
            ahora: Date.now(),
            graciaMs: GRACIA_MS,
          }),
        );
      } catch {
        /* sin red: se reintenta en el siguiente ciclo */
      }
    };

    // --- Sesión de voz ---
    const alEvento = (e: EventoSesion) => {
      limitador = crearLimitador();
      if (e.tipo === "conectado") aplicarPropio({ tipo: "enchufar", abonado: identity, linea: e.linea });
      else {
        vigilancia = null;
        aplicarPropio({ tipo: "desenchufar", abonado: identity, linea: e.linea });
      }
    };

    const sesion = crearSesionVoz(
      LINEAS,
      {
        conectar: async (linea) => {
          const n = numeroRef.current;
          const datosToken = n ? { ...yoDatos, numero: n.numero, numeroDesde: n.desde } : yoDatos;
          const room = await entrarParty(linea.sala, datosToken, linea.capacidad, {
            alCambiarHablantes: (ids) => {
              actualizar((e) => marcarHablantes(e, linea.id, ids));
              if (ids.length > 0 && vigilancia) vigilancia = alActividad(vigilancia, Date.now());
              enviarHablando(ids.includes(identity), room);
            },
            alCortarse: () => {
              if (partyRef.current === room) partyRef.current = null;
              sesion.cortada();
            },
            alNecesitarGesto: () => {
              necesitaGesto.current = true;
            },
            alCambiarParticipantes: (otros) => {
              const ahora = Date.now();
              vigilancia = vigilancia ? alCambiarOtros(vigilancia, otros, ahora) : crearVigilancia(ahora, otros);
              void sondear(); // quien entra o sale de mi party se ve al momento
            },
          });
          partyRef.current = room;
          vigilancia = crearVigilancia(Date.now(), room.remoteParticipants.size);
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

    void sondear();
    const sondeo = setInterval(sondear, SONDEO_MS);

    // --- Auto-desconexión: solo en la party o sin actividad (ver lib/inactividad.ts) ---
    const marcarActividad = () => {
      if (vigilancia) vigilancia = alActividad(vigilancia, Date.now());
    };
    window.addEventListener("pointerdown", marcarActividad);
    window.addEventListener("keydown", marcarActividad);
    const vigilante = setInterval(() => {
      if (!vigilancia || !sesion.lineaActual()) return;
      const motivo = motivoCorte(vigilancia, Date.now());
      if (!motivo) return;
      console.info("Desenchufado automático:", motivo);
      vigilancia = null;
      void sesion.desenchufar(); // el Tablero ve que ya no estoy en la línea y devuelve el cable
    }, COMPROBAR_INACTIVIDAD_MS);

    // --- Cierre ---
    // Al cerrar o recargar, la cola de la sesión no llega a ejecutarse: se corta la party directamente.
    // (livekit-client también desconecta en pagehide/beforeunload con disconnectOnPageLeave.)
    const alSalirDePagina = () => {
      const room = partyRef.current;
      if (room) void salirParty(room);
      void sesion.cerrar();
    };
    window.addEventListener("pagehide", alSalirDePagina);
    window.addEventListener("beforeunload", alSalirDePagina);

    return () => {
      vivo = false;
      window.removeEventListener("pagehide", alSalirDePagina);
      window.removeEventListener("beforeunload", alSalirDePagina);
      window.removeEventListener("pointerdown", marcarActividad);
      window.removeEventListener("keydown", marcarActividad);
      clearInterval(sondeo);
      clearInterval(vigilante);
      if (temporizadorHablando) clearTimeout(temporizadorHablando);
      alSalirDePagina(); // desmontar: misma limpieza
      if (sesionRef.current === sesion) sesionRef.current = null;
    };
  }, [identity, nombre, colorCable]);

  // Número nuevo tras una colisión: se publica en la party en la que esté (si no, irá en el próximo token).
  const numeroActual = numero?.numero ?? null;
  const numeroDesde = numero?.desde ?? null;
  useEffect(() => {
    const room = partyRef.current;
    if (!room || numeroActual === null || numeroDesde === null) return;
    publicarNumero(room, numeroActual, numeroDesde).catch(() => undefined);
  }, [numeroActual, numeroDesde]);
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
  return { estado, eventos, numeros, desbloquearAudio };
}
