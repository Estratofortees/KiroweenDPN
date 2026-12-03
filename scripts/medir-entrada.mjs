// Mide cuánto tarda en verse la centralita desde que se confirma el nombre en la tarjeta.
// Uso: con la app servida (next start), `node scripts/medir-entrada.mjs [url] [repeticiones]`.
// Abre Chrome con la caché vacía, limita la red a una conexión normal (20 Mbit/s, 40 ms de RTT),
// espera un rato en la tarjeta (lo que tarda alguien en escribir) y confirma el nombre.
import { chromium } from "playwright";

const URL = process.argv[2] ?? "http://localhost:3124/";
const REPETICIONES = Number(process.argv[3] ?? 3);
const PERFILES = [
  { nombre: "red normal (20 Mbit/s, 40 ms)", bajada: 20e6 / 8, subida: 5e6 / 8, latencia: 40 },
  { nombre: "sin límite (localhost)", bajada: -1, subida: -1, latencia: 0 },
];
const ESPERAS_MS = [3000, 0]; // escribiendo con calma / confirmando nada más cargar

async function medir(perfil, esperaMs) {
  const navegador = await chromium.launch({ channel: "chrome" });
  const contexto = await navegador.newContext({ viewport: { width: 1280, height: 800 } });
  const pagina = await contexto.newPage();
  const cdp = await contexto.newCDPSession(pagina);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false,
    downloadThroughput: perfil.bajada,
    uploadThroughput: perfil.subida,
    latency: perfil.latencia,
  });
  // Los WebSocket (LiveKit) no salen en Resource Timing: se apuntan desde CDP, en ms de reloj.
  const sockets = new Map();
  cdp.on("Network.webSocketCreated", (e) => sockets.set(e.requestId, { url: e.url, creado: Date.now() }));
  cdp.on("Network.webSocketHandshakeResponseReceived", (e) => {
    const s = sockets.get(e.requestId);
    if (s) s.abierto = Date.now();
  });
  await pagina.addInitScript(() => {
    window.__medida = { largas: [] };
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) window.__medida.largas.push({ inicio: e.startTime, dura: e.duration });
    }).observe({ type: "longtask", buffered: true });
    let cambio = 0;
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) if (!e.hadRecentInput) cambio += e.value;
      window.__medida.cls = cambio;
    }).observe({ type: "layout-shift", buffered: true });
    // Momento en que el tablero entra en el DOM y primer fotograma pintado después.
    new MutationObserver((_, obs) => {
      if (window.__medida.t0 === undefined || !document.querySelector("svg.tablero")) return;
      window.__medida.tDom = performance.now();
      requestAnimationFrame(() => setTimeout(() => (window.__medida.tFrame = performance.now()), 0));
      obs.disconnect();
    }).observe(document, { childList: true, subtree: true });
    addEventListener(
      "submit",
      () => {
        window.__medida.t0 = performance.now();
        window.__medida.clsAntes = cambio;
      },
      true,
    );
  });
  await pagina.goto(URL, { waitUntil: "load" });
  await pagina.waitForTimeout(esperaMs);
  await pagina.fill("#nombre-abonado", "Inés");
  await pagina.click(".tarjeta-boton");
  const relojClic = Date.now();
  await pagina.waitForSelector("svg.tablero");
  await pagina.waitForFunction(() => window.__medida.tFrame !== undefined);
  const { tDom, tFrame } = await pagina.evaluate(() => window.__medida);
  // Espera a que todas las imágenes del tablero y el fondo de la escena estén descargadas y decodificadas.
  const tImagenes = await pagina.evaluate(async () => {
    const svg = document.querySelector("svg.tablero");
    const hrefs = [...svg.querySelectorAll("image")].map((i) => i.getAttribute("href"));
    const fondo = getComputedStyle(document.querySelector(".escena")).backgroundImage.match(/url\("?(.*?)"?\)/)?.[1];
    if (fondo) hrefs.push(new URL(fondo, location.href).pathname);
    await Promise.all(
      [...new Set(hrefs)].map((h) => {
        const img = new Image();
        img.src = h;
        return img.decode().catch(() => undefined);
      }),
    );
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    return performance.now();
  });
  await pagina.waitForTimeout(perfil.latencia ? 4000 : 1500); // deja que acabe la voz para verla en la tabla
  const datos = await pagina.evaluate(() => {
    const m = window.__medida;
    const recursos = performance
      .getEntriesByType("resource")
      .map((r) => ({ nombre: new URL(r.name).pathname, tipo: r.initiatorType, inicio: r.startTime, fin: r.responseEnd, bytes: r.transferSize }));
    return { t0: m.t0, largas: m.largas, clsDespues: (m.cls ?? 0) - (m.clsAntes ?? 0), recursos };
  });
  await navegador.close();
  const t0 = datos.t0;
  const despues = datos.recursos.filter((r) => r.fin > t0).map((r) => ({ ...r, inicio: r.inicio - t0, fin: r.fin - t0 }));
  return {
    dom: tDom - t0,
    frame: tFrame - t0,
    visible: tImagenes - t0,
    cls: datos.clsDespues,
    largas: datos.largas.filter((l) => l.inicio + l.dura > t0).map((l) => Math.round(l.dura)),
    despues,
    sockets: [...sockets.values()].map((s) => ({ url: new URL(s.url).host, inicio: s.creado - relojClic, fin: (s.abierto ?? NaN) - relojClic })),
  };
}

const r = (n) => Math.round(n);
for (const perfil of PERFILES) {
  for (const espera of ESPERAS_MS) {
    const tandas = [];
    for (let i = 0; i < REPETICIONES; i++) tandas.push(await medir(perfil, espera));
    const mediana = (f) => r(tandas.map(f).sort((a, b) => a - b)[Math.floor(tandas.length / 2)]);
    console.log(`\n## ${perfil.nombre}, confirmando a los ${espera} ms de cargar (mediana de ${REPETICIONES})`);
    console.log(`tablero en el DOM: ${mediana((t) => t.dom)} ms · primer fotograma: ${mediana((t) => t.frame)} ms · todo pintado: ${mediana((t) => t.visible)} ms · CLS: ${tandas[0].cls.toFixed(3)} · tareas largas: ${tandas[0].largas.join(", ") || "ninguna"}`);
    console.log("peticiones que terminan después de confirmar (primera tanda):");
    for (const p of tandas[0].despues.sort((a, b) => a.inicio - b.inicio)) {
      console.log(`  ${r(p.inicio).toString().padStart(6)} → ${r(p.fin).toString().padStart(6)} ms  ${(p.bytes / 1024).toFixed(0).padStart(6)} KB  ${p.nombre}`);
    }
    for (const s of tandas[0].sockets) console.log(`  ${r(s.inicio).toString().padStart(6)} → ${r(s.fin).toString().padStart(6)} ms  WebSocket ${s.url}`);
  }
}
