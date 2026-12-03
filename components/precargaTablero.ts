// Imágenes de las pantallas 2 y 3. Se descargan y decodifican mientras el abonado escribe su nombre
// en la tarjeta, para que el tablero se pinte entero en cuanto confirma. Si se añade una imagen al
// tablero, hay que añadirla aquí.
export const IMAGENES_TABLERO = [
  "/figma/fondos/tablero-centro.webp",
  "/figma/fondos/tablero-ambiente.webp",
  "/figma/lampara/apagada.webp",
  "/figma/lampara/encendida.webp",
  "/figma/lampara/hablando.webp",
  "/figma/clavija/normal.webp",
  "/figma/clavija/foco.webp",
  "/figma/clavija/enchufada.webp",
  "/figma/clavija-macho.webp",
  "/figma/placa/vacia.webp",
  "/figma/reloj/esfera.webp",
  "/figma/reloj/cristal.webp",
  "/figma/interruptor/abierto.webp",
  "/figma/pasacables/labio.webp",
  "/figma/tarjeta-mini/papel.webp",
  "/figma/texturas/trenzado.webp",
] as const;

/** Los dos fondos: sin ellos el tablero se vería a trozos. */
const FONDOS = new Set<string>(["/figma/fondos/tablero-centro.webp", "/figma/fondos/tablero-ambiente.webp"]);

// Se guardan las referencias: mientras existan, el navegador mantiene las imágenes decodificadas.
let precargadas: HTMLImageElement[] | null = null;
let fondos: Promise<void> | null = null;
let fondosListos = false;

/** Descarga y decodifica las imágenes del tablero una sola vez, con prioridad baja. */
export function precargarTablero(): void {
  if (precargadas || typeof window === "undefined") return;
  const decodificadas: Promise<void>[] = [];
  precargadas = IMAGENES_TABLERO.map((src) => {
    const img = new Image();
    img.decoding = "async";
    img.fetchPriority = "low"; // no compite con las imágenes de la propia tarjeta
    img.src = src;
    const d = img.decode().catch(() => undefined); // si falla, el tablero la pedirá de nuevo al pintarse
    if (FONDOS.has(src)) decodificadas.push(d);
    return img;
  });
  fondos = Promise.all(decodificadas).then(() => {
    fondosListos = true;
  });
}

/** ¿Están ya decodificados los fondos? Si es así, el tablero se pinta sin esperar. */
export function fondosDelTableroListos(): boolean {
  return fondosListos;
}

/** Se resuelve cuando los fondos están decodificados (o han fallado: entonces no se espera más). */
export function esperarFondosDelTablero(): Promise<void> {
  precargarTablero();
  return fondos ?? Promise.resolve();
}

/** Lanza la precarga cuando la tarjeta ya está pintada y el navegador queda libre. */
export function precargarTableroAlTerminarDeCargar(): () => void {
  let idle: number | null = null;
  const lanzar = () => {
    const ric = window.requestIdleCallback;
    if (ric) idle = ric(precargarTablero, { timeout: 500 });
    else precargarTablero();
  };
  if (document.readyState === "complete") lanzar();
  else window.addEventListener("load", lanzar, { once: true });
  return () => {
    window.removeEventListener("load", lanzar);
    if (idle !== null) window.cancelIdleCallback?.(idle);
  };
}
