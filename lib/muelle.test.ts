import { describe, expect, it } from "vitest";
import { avanzarVuelta, crearVuelta, holguraExtra, MUELLE_DURACION_MAX_MS, VUELTA_REDUCIDA_MS, type Vuelta } from "./muelle";

const DESDE = { x: 562, y: 300 };
const HACIA = { x: 812, y: 572 };

/** Ejecuta la vuelta a `fps` y devuelve la duración, el rebote máximo (px más allá del destino) y la traza. */
function correr(fps: number, reducido = false) {
  const v: Vuelta = crearVuelta(DESDE, HACIA, reducido);
  const dx = HACIA.x - DESDE.x;
  const dy = HACIA.y - DESDE.y;
  const largo = Math.hypot(dx, dy);
  let rebote = 0;
  let ms = 0;
  const traza: { ms: number; x: number; y: number }[] = [];
  let fin = false;
  while (!fin && ms < 2000) {
    fin = avanzarVuelta(v, 1000 / fps);
    ms += 1000 / fps;
    // Proyección sobre la dirección del recorrido: > largo es pasarse.
    const avance = ((v.pos.x - DESDE.x) * dx + (v.pos.y - DESDE.y) * dy) / largo;
    rebote = Math.max(rebote, avance - largo);
    traza.push({ ms, ...v.pos });
  }
  return { ms, rebote, traza, v };
}

describe("vuelta con muelle", () => {
  it("termina exactamente en el destino entre 450 y 650 ms", () => {
    const r = correr(60);
    expect(r.v.pos).toEqual(HACIA);
    expect(r.ms).toBeGreaterThanOrEqual(450);
    expect(r.ms).toBeLessThanOrEqual(MUELLE_DURACION_MAX_MS + 17);
  });

  it("se pasa unos pocos píxeles y vuelve", () => {
    const r = correr(60);
    expect(r.rebote).toBeGreaterThan(1);
    expect(r.rebote).toBeLessThan(8);
  });

  it("no depende de los FPS", () => {
    // 30 y 120 FPS coinciden cada 33,3 ms: el fotograma i de 30 FPS es el 4i+3 de 120 FPS.
    const a = correr(30).traza;
    const b = correr(120).traza;
    for (const i of [2, 7, 12]) {
      const pa = a[i];
      const pb = b[4 * i + 3];
      expect(pb.ms).toBeCloseTo(pa.ms, 6);
      expect(Math.hypot(pa.x - pb.x, pa.y - pb.y)).toBeLessThan(1);
    }
  });

  it("con movimiento reducido dura ~150 ms y no se pasa", () => {
    const r = correr(60, true);
    expect(r.v.pos).toEqual(HACIA);
    expect(r.ms).toBeLessThanOrEqual(VUELTA_REDUCIDA_MS + 17);
    expect(r.rebote).toBeLessThanOrEqual(1e-9);
  });

  it("la holgura extra crece con la velocidad y es 0 en reposo", () => {
    expect(holguraExtra({ x: 0, y: 0 })).toBe(0);
    expect(holguraExtra({ x: 300, y: 0 })).toBeLessThan(holguraExtra({ x: 1200, y: 0 }));
    expect(holguraExtra({ x: 1e5, y: 0 })).toBeCloseTo(0.03);
  });
});
