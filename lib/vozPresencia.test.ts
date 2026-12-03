import { describe, expect, it } from "vitest";
import { COLORES_CABLE, LINEAS } from "../config/lineas";
import { aplicarMensaje } from "./centralita";
import { crearLimitador, decidirEnvio, INTERVALO_HABLANDO_MS } from "./hablando";
import { completarAbonados, debeCeder, estadoVacio, marcarHablantes, quitarAbonado, reconciliar } from "./presencia";
import { asegurarSala, ocupantesDe, urlHttp, type ClienteSalas } from "./salas";
import { crearSesionVoz, ErrorMicro, ErrorSalaLlena, ErrorToken, motivoDeError, type EventoSesion } from "./sesionVoz";
import { decidirAcceso, validarPeticionToken } from "./token";
import type { Abonado, EstadoTablero } from "./tipos";

const valida = { sala: "party-1", nombre: "  Ana ", identity: "ab-12345678", colorCable: COLORES_CABLE[1] };

function abonado(identity: string, colorCable = ""): Abonado {
  return { identity, nombre: identity, colorCable, lineaActual: null, hablando: false, silenciado: false };
}

function lineasDe(e: EstadoTablero): Record<string, string[]> {
  return Object.fromEntries(Object.entries(e.lineas).map(([id, l]) => [id, l.abonados.map((a) => a.identity)]));
}

describe("validarPeticionToken", () => {
  it("acepta una petición válida, recorta el nombre y pasa el color a minúsculas", () => {
    const r = validarPeticionToken({ ...valida, colorCable: COLORES_CABLE[1].toUpperCase() }, LINEAS, COLORES_CABLE);
    expect(r).toEqual({ ok: true, peticion: { ...valida, nombre: "Ana", colorCable: COLORES_CABLE[1] } });
  });

  it.each([
    ["cuerpo null", null],
    ["sala desconocida", { ...valida, sala: "party-7" }],
    ["nombre vacío", { ...valida, nombre: "   " }],
    ["nombre de 31 caracteres", { ...valida, nombre: "x".repeat(31) }],
    ["identity con espacios", { ...valida, identity: "ab 1" }],
    ["color fuera de la paleta", { ...valida, colorCable: "#ff00ff" }],
    ["tipos erróneos", { ...valida, nombre: 3 }],
  ])("rechaza %s", (_, cuerpo) => {
    expect(validarPeticionToken(cuerpo, LINEAS, COLORES_CABLE).ok).toBe(false);
  });

  it("acepta el número de abonado si viene con su fecha, y rechaza uno que no vale", () => {
    const r = validarPeticionToken({ ...valida, numero: 7, numeroDesde: 1000 }, LINEAS, COLORES_CABLE);
    expect(r.ok && r.peticion.numero).toEqual({ numero: 7, desde: 1000 });
    expect(validarPeticionToken({ ...valida, numero: 0, numeroDesde: 1000 }, LINEAS, COLORES_CABLE).ok).toBe(false);
    expect(validarPeticionToken({ ...valida, numero: 7 }, LINEAS, COLORES_CABLE).ok).toBe(false);
  });

  it("acepta la sala centralita", () => {
    expect(validarPeticionToken({ ...valida, sala: "centralita" }, LINEAS, COLORES_CABLE).ok).toBe(true);
  });
});

describe("decidirAcceso", () => {
  it("deja entrar hasta la capacidad y rechaza al quinto", () => {
    expect(decidirAcceso(["a", "b", "c"], "d", 4)).toBe("permitir");
    expect(decidirAcceso(["a", "b", "c", "d"], "e", 4)).toBe("llena");
  });
  it("una identity que ya está dentro se reconecta aunque esté llena", () => {
    expect(decidirAcceso(["a", "b", "c", "d"], "c", 4)).toBe("permitir");
  });
});

describe("ocupantesDe", () => {
  const cliente = (listParticipants: ClienteSalas["listParticipants"]): ClienteSalas => ({
    listRooms: async () => [],
    createRoom: async () => undefined,
    listParticipants,
  });
  it("una sala que no existe (404) cuenta como vacía", async () => {
    const e = Object.assign(new Error("requested room does not exist"), { status: 404, code: "not_found" });
    expect(await ocupantesDe(cliente(async () => Promise.reject(e)), "party-1")).toEqual([]);
  });
  it("otro fallo de LiveKit se lanza (la ruta responde 503)", async () => {
    await expect(ocupantesDe(cliente(async () => Promise.reject(new Error("timeout"))), "party-1")).rejects.toThrow("timeout");
  });
  it("asegurarSala crea la sala con capacidad 4 solo si no existe", async () => {
    const creadas: unknown[] = [];
    const c: ClienteSalas = { ...cliente(async () => []), createRoom: async (o) => void creadas.push(o) };
    await asegurarSala(c, LINEAS[0]);
    expect(creadas).toEqual([{ name: "party-1", maxParticipants: 4, emptyTimeout: 600 }]);
    await asegurarSala({ ...c, listRooms: async () => [{ name: "party-1", maxParticipants: 4 }] }, LINEAS[0]);
    expect(creadas).toHaveLength(1);
  });
});

describe("urlHttp", () => {
  it("solo cambia el esquema", () => {
    expect(urlHttp("wss://centralita.livekit.cloud")).toBe("https://centralita.livekit.cloud");
    expect(urlHttp("ws://localhost:7880")).toBe("http://localhost:7880");
    expect(urlHttp("https://x")).toBe("https://x");
  });
});

describe("aplicarMensaje", () => {
  it("enchufar, cambiar de línea, hablar y desenchufar", () => {
    let e = estadoVacio(LINEAS);
    e = aplicarMensaje(e, { tipo: "enchufar", abonado: "ab-a", linea: "L01" });
    e = aplicarMensaje(e, { tipo: "enchufar", abonado: "ab-b", linea: "L01" });
    e = aplicarMensaje(e, { tipo: "enchufar", abonado: "ab-a", linea: "L02" });
    expect(lineasDe(e).L01).toEqual(["ab-b"]);
    expect(lineasDe(e).L02).toEqual(["ab-a"]);
    e = aplicarMensaje(e, { tipo: "hablando", abonado: "ab-a", linea: "L02", hablando: true });
    expect(e.lineas.L02.alguienHabla).toBe(true);
    e = aplicarMensaje(e, { tipo: "desenchufar", abonado: "ab-a", linea: "L02" });
    expect(lineasDe(e).L02).toEqual([]);
    expect(e.lineas.L02.alguienHabla).toBe(false);
  });
});

describe("presencia", () => {
  it("completarAbonados rellena el color por defecto desde el directorio y respeta uno válido", () => {
    let e = aplicarMensaje(estadoVacio(LINEAS), { tipo: "enchufar", abonado: "ab-a", linea: "L01" });
    e = { lineas: { ...e.lineas, L02: { abonados: [abonado("ab-b", COLORES_CABLE[2])], alguienHabla: false } } };
    const dir = { "ab-a": { nombre: "Ana", colorCable: COLORES_CABLE[0] }, "ab-b": { nombre: "Bea", colorCable: COLORES_CABLE[3] } };
    const r = completarAbonados(e, dir, COLORES_CABLE);
    expect(r.lineas.L01.abonados[0]).toMatchObject({ nombre: "Ana", colorCable: COLORES_CABLE[0] });
    expect(r.lineas.L02.abonados[0].colorCable).toBe(COLORES_CABLE[2]);
  });

  it("quitarAbonado y marcarHablantes", () => {
    let e = aplicarMensaje(estadoVacio(LINEAS), { tipo: "enchufar", abonado: "ab-a", linea: "L01" });
    e = marcarHablantes(e, "L01", ["ab-a"]);
    expect(e.lineas.L01.alguienHabla).toBe(true);
    e = quitarAbonado(e, "ab-a");
    expect(lineasDe(e).L01).toEqual([]);
  });

  it("reconciliar: mi línea la decide la sesión y un mensaje reciente gana a la instantánea", () => {
    const local = aplicarMensaje(estadoVacio(LINEAS), { tipo: "enchufar", abonado: "ab-b", linea: "L02" });
    const instantanea = estadoVacio(LINEAS);
    instantanea.lineas.L01 = { abonados: [abonado("ab-b"), abonado("ab-c"), abonado("yo")], alguienHabla: false };
    const r = reconciliar({
      local,
      instantanea,
      yo: { identity: "yo", linea: "L03", nombre: "Yo", colorCable: COLORES_CABLE[0] },
      recientes: { "ab-b": 1000 },
      ahora: 2000,
      graciaMs: 4000,
    });
    expect(lineasDe(r).L01).toEqual(["ab-c"]);
    expect(lineasDe(r).L02).toEqual(["ab-b"]);
    expect(lineasDe(r).L03).toEqual(["yo"]);
    // Idempotente
    const r2 = reconciliar({ local: r, instantanea, yo: { identity: "yo", linea: "L03", nombre: "Yo", colorCable: COLORES_CABLE[0] }, recientes: { "ab-b": 1000 }, ahora: 2000, graciaMs: 4000 });
    expect(r2).toEqual(r);
  });

  it("reconciliar: quién habla sale de la instantánea en otras líneas y del estado local en la mía", () => {
    const yo = { identity: "yo", linea: "L01", nombre: "Yo", colorCable: COLORES_CABLE[0] };
    let local = estadoVacio(LINEAS);
    local.lineas.L01 = { abonados: [abonado("ab-a"), abonado("yo")], alguienHabla: false };
    local = marcarHablantes(local, "L01", ["ab-a"]);
    const instantanea = estadoVacio(LINEAS);
    instantanea.lineas.L01 = { abonados: [abonado("ab-a"), abonado("yo")], alguienHabla: false }; // va retrasada
    instantanea.lineas.L02 = { abonados: [{ ...abonado("ab-b"), hablando: true }], alguienHabla: true };
    const r = reconciliar({ local, instantanea, yo, recientes: {}, ahora: 0, graciaMs: 4000 });
    expect(r.lineas.L01.alguienHabla).toBe(true);
    expect(r.lineas.L02.alguienHabla).toBe(true);
    instantanea.lineas.L02 = { abonados: [abonado("ab-b")], alguienHabla: false };
    expect(reconciliar({ local: r, instantanea, yo, recientes: {}, ahora: 0, graciaMs: 4000 }).lineas.L02.alguienHabla).toBe(false);
  });
  it("debeCeder: con 5 dentro solo cede el último en llegar", () => {
    const ps = ["a", "b", "c", "d", "e"].map((identity, i) => ({ identity, joinedAt: i }));
    expect(ps.filter((p) => debeCeder(ps, p.identity, 4)).map((p) => p.identity)).toEqual(["e"]);
  });
});

describe("limitador de hablando", () => {
  it("no repite valores y espera 250 ms entre envíos", () => {
    let l = crearLimitador();
    let r = decidirEnvio(l, true, 0);
    expect(r.enviar).toBe(true);
    l = r.limitador;
    r = decidirEnvio(l, true, 10);
    expect(r.enviar).toBe(false);
    l = r.limitador;
    r = decidirEnvio(l, false, 100);
    expect(r).toMatchObject({ enviar: false, reintentarEn: INTERVALO_HABLANDO_MS - 100 });
    l = r.limitador;
    r = decidirEnvio(l, false, 250);
    expect(r.enviar).toBe(true);
  });
});

describe("sesionVoz", () => {
  function preparar(fallo?: Record<string, unknown>) {
    const abiertas = new Set<string>();
    const eventos: EventoSesion[] = [];
    const sesion = crearSesionVoz(
      LINEAS,
      {
        conectar: async (l) => {
          await new Promise((r) => setTimeout(r, 1));
          if (fallo?.[l.id]) throw fallo[l.id];
          abiertas.add(l.id);
          return { salir: async () => void abiertas.delete(l.id) };
        },
      },
      (e) => eventos.push(e),
    );
    return { sesion, abiertas, eventos };
  }

  it("al cambiar de línea sale de la anterior antes de entrar", async () => {
    const { sesion, abiertas, eventos } = preparar();
    expect(await sesion.enchufar("L01")).toEqual({ ok: true });
    expect(await sesion.enchufar("L02")).toEqual({ ok: true });
    expect([...abiertas]).toEqual(["L02"]);
    expect(eventos).toEqual([
      { tipo: "conectado", linea: "L01" },
      { tipo: "desconectado", linea: "L01" },
      { tipo: "conectado", linea: "L02" },
    ]);
  });

  it("dos gestos seguidos: solo queda abierta la del último", async () => {
    const { sesion, abiertas } = preparar();
    const [a, b] = await Promise.all([sesion.enchufar("L01"), sesion.enchufar("L02")]);
    expect(a).toEqual({ ok: false, motivo: "conexion" }); // superado: el tablero lo ignora por viejo
    expect(b).toEqual({ ok: true });
    expect([...abiertas]).toEqual(["L02"]);
  });

  it("traduce cada error a su motivo y nunca rechaza", async () => {
    const { sesion } = preparar({ L01: new ErrorToken("llena"), L02: new ErrorMicro("NotAllowedError"), L03: new TypeError("red") });
    expect(await sesion.enchufar("L01")).toEqual({ ok: false, motivo: "llena" });
    expect(await sesion.enchufar("L02")).toEqual({ ok: false, motivo: "microfono" });
    expect(await sesion.enchufar("L03")).toEqual({ ok: false, motivo: "conexion" });
    expect(motivoDeError(new ErrorSalaLlena())).toBe("llena");
    expect(motivoDeError(new ErrorToken("sin_servicio"))).toBe("conexion");
  });

  it("un corte emite 'cortado' y deja la sesión sin línea", async () => {
    const { sesion, eventos } = preparar();
    await sesion.enchufar("L05");
    sesion.cortada();
    expect(sesion.lineaActual()).toBeNull();
    expect(eventos.at(-1)).toEqual({ tipo: "cortado", linea: "L05" });
  });
});
