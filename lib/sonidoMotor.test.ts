import { describe, expect, it, vi } from "vitest";
import {
  GANANCIA_AMBIENTE,
  crearMotorSonido,
  type ContextoLike,
  type FuenteLike,
  type GananciaLike,
  type NombreArchivo,
} from "./sonidoMotor";

function simulado() {
  const fuentes: FuenteLike[] = [];
  const ganancias: GananciaLike[] = [];
  const ctx = {
    currentTime: 0,
    state: "suspended",
    destination: {},
    resume: vi.fn(async () => undefined),
    decodeAudioData: vi.fn(async (d: ArrayBuffer) => ({ datos: d })),
    createBufferSource: vi.fn(() => {
      const f: FuenteLike = {
        buffer: null,
        loop: false,
        playbackRate: { value: 1 },
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
      };
      fuentes.push(f);
      return f;
    }),
    createGain: vi.fn(() => {
      const g: GananciaLike = {
        gain: { value: 1, setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn() },
        connect: vi.fn(),
      };
      ganancias.push(g);
      return g;
    }),
  };
  return { ctx: ctx as unknown as ContextoLike & typeof ctx, fuentes, ganancias };
}

const todos = async () => new ArrayBuffer(8);

describe("crearMotorSonido", () => {
  it("reproduce sin decodificar y empieza en menos de 50 ms", async () => {
    const { ctx, fuentes } = simulado();
    const m = crearMotorSonido({ crearContexto: () => ctx, cargar: todos });
    await m.precargar();
    expect(ctx.decodeAudioData).toHaveBeenCalledTimes(5);
    ctx.decodeAudioData.mockClear();
    expect(m.reproducir("enchufar")).toBe(true);
    expect(ctx.decodeAudioData).not.toHaveBeenCalled();
    expect(fuentes[0].start).toHaveBeenCalledTimes(1);
    expect(m.ultimaLatenciaMs).not.toBeNull();
    expect(m.ultimaLatenciaMs!).toBeLessThan(50);
  });

  it("precarga solo los archivos pedidos y no repite los ya cargados", async () => {
    const { ctx } = simulado();
    const cargados: NombreArchivo[] = [];
    const m = crearMotorSonido({
      crearContexto: () => ctx,
      cargar: async (n) => {
        cargados.push(n);
        return new ArrayBuffer(1);
      },
    });
    await m.precargar(["enchufar", "timbre"]);
    expect(cargados).toEqual(["enchufar", "timbre"]);
    expect(m.reproducir("enchufar")).toBe(true);
    expect(m.reproducir("desenchufar")).toBe(false);
    await m.precargar();
    expect(cargados.sort()).toEqual(["ambiente", "conexion", "desenchufar", "enchufar", "timbre"]);
  });
  it("rebote reutiliza desenchufar más grave y suave", async () => {
    const { ctx, fuentes, ganancias } = simulado();
    const cargados: NombreArchivo[] = [];
    const m = crearMotorSonido({
      crearContexto: () => ctx,
      cargar: async (n) => {
        cargados.push(n);
        return new ArrayBuffer(1);
      },
    });
    await m.precargar();
    m.reproducir("rebote");
    expect(fuentes[0].playbackRate.value).toBeLessThan(1);
    expect(ganancias[0].gain.value).toBeLessThan(1);
  });

  it("omite en silencio los archivos que faltan o no se decodifican", async () => {
    const { ctx } = simulado();
    ctx.decodeAudioData.mockImplementation(async () => {
      throw new Error("mal");
    });
    const m = crearMotorSonido({
      crearContexto: () => ctx,
      cargar: async (n) => (n === "timbre" ? null : new ArrayBuffer(1)),
    });
    await expect(m.precargar()).resolves.toBeUndefined();
    expect(m.reproducir("timbre")).toBe(false);
    expect(m.reproducir("enchufar")).toBe(false);
  });

  it("omite un sonido que aún no está cargado", () => {
    const { ctx } = simulado();
    const m = crearMotorSonido({ crearContexto: () => ctx, cargar: todos });
    expect(m.reproducir("enchufar")).toBe(false);
  });

  it("funciona en silencio sin Web Audio", async () => {
    const m = crearMotorSonido({ crearContexto: () => null, cargar: todos });
    await expect(m.precargar()).resolves.toBeUndefined();
    expect(m.reproducir("enchufar")).toBe(false);
    expect(() => {
      m.primerGesto();
      m.fijarAmbiente(false);
      m.fijarAmbiente(true);
    }).not.toThrow();
  });

  it("el ambiente no suena antes del primer gesto y luego va en bucle a 0,05", async () => {
    const { ctx, fuentes, ganancias } = simulado();
    const m = crearMotorSonido({ crearContexto: () => ctx, cargar: todos });
    await m.precargar();
    expect(fuentes).toHaveLength(0);
    m.primerGesto();
    expect(ctx.resume).toHaveBeenCalled();
    expect(fuentes).toHaveLength(1);
    expect(fuentes[0].loop).toBe(true);
    expect(ganancias[0].gain.linearRampToValueAtTime).toHaveBeenCalledWith(GANANCIA_AMBIENTE, expect.any(Number));
  });

  it("si el gesto llega antes de acabar la carga, el ambiente arranca al terminar", async () => {
    const { ctx, fuentes } = simulado();
    const m = crearMotorSonido({ crearContexto: () => ctx, cargar: todos });
    const carga = m.precargar();
    m.primerGesto();
    await carga;
    expect(fuentes).toHaveLength(1);
  });

  it("respeta apagar el ambiente antes del primer gesto", async () => {
    const { ctx, fuentes } = simulado();
    const m = crearMotorSonido({ crearContexto: () => ctx, cargar: todos });
    await m.precargar();
    m.fijarAmbiente(false);
    m.primerGesto();
    expect(fuentes).toHaveLength(0);
    expect(m.ambienteActivo).toBe(false);
  });

  it("apagar el ambiente lo detiene sin afectar a los sonidos de acción", async () => {
    const { ctx, fuentes } = simulado();
    const m = crearMotorSonido({ crearContexto: () => ctx, cargar: todos });
    await m.precargar();
    m.primerGesto();
    m.fijarAmbiente(false);
    expect(fuentes[0].stop).toHaveBeenCalled();
    expect(m.reproducir("enchufar")).toBe(true);
    // Sigue apagado: ni la carga ni otro gesto lo reinician.
    m.primerGesto();
    expect(fuentes.filter((f) => f.loop)).toHaveLength(1);
    // Al encenderlo de nuevo, vuelve a sonar.
    m.fijarAmbiente(true);
    expect(fuentes.filter((f) => f.loop)).toHaveLength(2);
  });
});
