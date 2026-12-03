"use client";
import { useEffect, useMemo, useRef, useState, type PointerEvent as EventoPuntero } from "react";
import { COLORES_CABLE, LINEAS } from "@/config/lineas";
import {
  ALTO_TABLERO,
  ANCHO_TABLERO,
  centroClavija,
  crearCuerda,
  OPCIONES_POR_DEFECTO,
  pasoCuerda,
  PASO_CUERDA_MS,
  punteroAEscenario,
  type Cuerda,
} from "@/lib/cuerda";
import { coloresDePilotos, lamparaDeLinea } from "@/lib/estado";
import { avanzarVuelta, crearVuelta, holguraExtra, type Vuelta } from "@/lib/muelle";
import {
  COMUNICA_MS,
  ENCHUFE_INICIAL,
  reducirEnchufe,
  type AccionEnchufe,
  type EstadoEnchufe,
} from "@/lib/resultadoEnchufe";
import { filasFicha, formatearNumero, type MapaNumeros } from "@/lib/numeroAbonado";
import { marcarYaEnchufo, yaEnchufoAlgunaVez } from "@/lib/primerEnchufe";
import { manejarSuelta } from "@/lib/suelta";
import type { EstadoTablero, EventosTablero, LineaId, Punto, ResultadoEnchufe } from "@/lib/tipos";
import Cable, { tonoDeColor } from "./Cable";
import type { ColorCable } from "./visual/CableTrenzado";
import Clavija from "./Clavija";
import InterruptorAmbiente from "./InterruptorAmbiente";
import Reloj from "./Reloj";
import useReducedMotion from "./useReducedMotion";
import ClavijaMacho, { HaloAyuda, MACHO } from "./visual/ClavijaMacho";
import Contadores from "./visual/Contadores";
import FichaAbonados from "./visual/FichaAbonados";
import Repisa, { LabioPasacables, type PersonaLinea } from "./visual/Repisa";
import Rejilla from "./visual/Rejilla";
import { INTERRUPTOR, PASACABLES, PUESTO } from "./visual/geometriaPuesto";

export const NOOP_EVENTOS: EventosTablero = {
  onEnchufar: () => Promise.resolve({ ok: true }),
  onDesenchufar: () => undefined,
  onSonido: () => undefined,
};

interface TableroProps {
  nombre: string;
  estado: EstadoTablero;
  eventos?: Partial<EventosTablero>;
  /** Identity del usuario, para encontrarse en `estado`. */
  abonadoId: string;
  /** Color elegido en la tarjeta de abonado. Manda sobre el que traiga `estado`. */
  colorCable?: string;
  /** Mi número de abonado, o null mientras se asigna. */
  numero?: number | null;
  /** Números de los demás abonados (presencia), por identity. */
  numeros?: MapaNumeros;
}

const REPISA: Punto = { x: PASACABLES.x, y: PASACABLES.y };
const RADIO_AGARRE = 22;
/** Clavija macho de pie en la repisa: imagen en (792, 560), así que la punta queda en (812, 572). */
const MACHO_REPOSO = { x: 792, y: 560 } as const;
const PUNTA_REPOSO: Punto = { x: MACHO_REPOSO.x + MACHO.punta.x, y: MACHO_REPOSO.y + MACHO.punta.y };
/** En la repisa el cable asoma del pasacables y empalma con el muelle de la clavija de pie. */
const FIN_CABLE_REPOSO: Punto = { x: 812, y: 630 };
const AGARRE_REPOSO = { x: 812, y: 600, r: 26 } as const;
/** Distancia de la punta al final del muelle en clavija-macho.png (69 − 12). */
const PUNTA_A_MUELLE_PX = MACHO.muelle.y - MACHO.punta.y;
/** Radio de la zona de la lámpara que abre su ficha de abonados (la lámpara mide 32 px). */
const RADIO_LAMPARA = 20;
/** Retardo al cerrar la ficha cuando el ratón sale de la lámpara, para que no parpadee. */
const CIERRE_FICHA_MS = 150;
const SIN_NUMEROS: MapaNumeros = {};
/** Quién abrió la ficha: el ratón la cierra al salir, un toque al tocar fuera y el teclado al perder el foco. */
type OrigenFicha = "raton" | "toque" | "teclado";
/** En `clavija/enchufada.png` el muelle acaba 26 px por debajo del centro: el cable sale de ahí. */
const MUELLE_ENCHUFADA_PX = 26;
const QUIETO_PX = 0.02; // por debajo de este movimiento por fotograma no se vuelve a pintar el cable
/** Fotograma más largo que se simula de una vez (pestaña en segundo plano, tirones). */
const FOTOGRAMA_MAX_MS = 100;

/**
 * Cómo se ve tu clavija macho:
 * - repisa: de pie en el pasacables (vista lateral).
 * - lateral: arrastrando un cable que estaba en la repisa; cuelga de la mano por la punta.
 * - frontal: arrastrando un cable que estaba enchufado; se ve el casquillo de frente.
 * - volviendo: soltado lejos o desenchufado; el muelle la recoge hasta la repisa (vista lateral).
 * - enchufado: no se dibuja (ya está en clavija/enchufada.png).
 */
type ModoMacho = "repisa" | "lateral" | "frontal" | "volviendo" | "enchufado";

/** Punto donde empalma el cable según el modo. `p` es el puntero (arrastrando) o el centro de la clavija (enchufado). */
function finDelCable(p: Punto, modo: ModoMacho): Punto {
  switch (modo) {
    case "repisa":
      return FIN_CABLE_REPOSO;
    case "lateral":
    case "volviendo":
      return { x: p.x, y: p.y + PUNTA_A_MUELLE_PX };
    case "frontal":
      return p;
    case "enchufado":
      return { x: p.x, y: p.y + MUELLE_ENCHUFADA_PX };
  }
}

/** Línea en la que aparece el abonado según `estado`, o null. */
export function lineaDeAbonado(estado: EstadoTablero, abonadoId: string): LineaId | null {
  for (const [id, linea] of Object.entries(estado.lineas)) {
    if (linea.abonados.some((a) => a.identity === abonadoId)) return id;
  }
  return null;
}

const NOMBRES_COLOR: Record<ColorCable, string> = { granate: "Burgundy", verde: "Hunter Green", azul: "Navy Blue", mostaza: "Goldenrod" };

export default function Tablero({
  nombre,
  estado,
  eventos,
  abonadoId,
  colorCable: colorElegido,
  numero = null,
  numeros = SIN_NUMEROS,
}: TableroProps) {
  const ev: EventosTablero = { ...NOOP_EVENTOS, ...eventos };

  // Dónde se dibuja el cable propio lo decide lib/resultadoEnchufe.ts: un gesto lo enchufa al momento
  // (pendiente), el resultado de onEnchufar lo confirma o lo devuelve, y un corte posterior también.
  // Vive en una ref (el número de intento hace falta al instante) y se refleja en un estado para pintar.
  const lineaEstado = lineaDeAbonado(estado, abonadoId);
  const enchufeRef = useRef<EstadoEnchufe>(ENCHUFE_INICIAL);
  const [enchufe, setEnchufe] = useState<EstadoEnchufe>(ENCHUFE_INICIAL);
  const lineaActual = enchufe.linea;
  // Brillo de ayuda de la clavija en la repisa: solo hasta el primer enchufe correcto de la sesión.
  // El Tablero solo se monta en el cliente (tras la tarjeta), así que se puede leer sessionStorage al empezar.
  const [yaEnchufo, setYaEnchufo] = useState(yaEnchufoAlgunaVez);
  // Tras el primer enchufe el brillo sigue montado lo justo para apagarse con el fundido de 400 ms.
  const [brilloMontado, setBrilloMontado] = useState(!yaEnchufo);
  useEffect(() => {
    if (!yaEnchufo) return;
    const t = setTimeout(() => setBrilloMontado(false), 500);
    return () => clearTimeout(t);
  }, [yaEnchufo]);
  /** Línea cuya lámpara parpadea «comunica» ahora mismo. */
  const [comunica, setComunica] = useState<LineaId | null>(null);
  const temporizadorComunica = useRef<ReturnType<typeof setTimeout> | null>(null);
  const montado = useRef(true);
  // Ficha de abonados de una línea, abierta al pasar por su lámpara, al tocarla o con el foco del teclado.
  const [ficha, setFicha] = useState<{ linea: LineaId; origen: OrigenFicha } | null>(null);
  const cierreFicha = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    montado.current = true;
    return () => {
      montado.current = false;
      if (temporizadorComunica.current) clearTimeout(temporizadorComunica.current);
      if (cierreFicha.current) clearTimeout(cierreFicha.current);
    };
  }, []);
  function abrirFicha(linea: LineaId, origen: OrigenFicha) {
    if (cierreFicha.current) clearTimeout(cierreFicha.current);
    cierreFicha.current = null;
    setFicha({ linea, origen });
  }
  /** Cierra la ficha si la abrió `origen` (y, si se da, si es la de `linea`). */
  function cerrarFicha(origen: OrigenFicha, linea?: LineaId, retardo = 0) {
    if (cierreFicha.current) clearTimeout(cierreFicha.current);
    cierreFicha.current = null;
    const cerrar = () => setFicha((f) => (f && f.origen === origen && (!linea || f.linea === linea) ? null : f));
    if (retardo > 0) cierreFicha.current = setTimeout(cerrar, retardo);
    else cerrar();
  }
  // En pantallas táctiles la ficha se cierra al tocar fuera de cualquier lámpara.
  const fichaPorToque = ficha?.origen === "toque";
  useEffect(() => {
    if (!fichaPorToque) return;
    const alTocar = (e: PointerEvent) => {
      if (e.target instanceof Element && e.target.closest("[data-zona-lampara]")) return;
      cerrarFicha("toque");
    };
    document.addEventListener("pointerdown", alTocar);
    return () => document.removeEventListener("pointerdown", alTocar);
  }, [fichaPorToque]);

  const yo = lineaEstado ? estado.lineas[lineaEstado]?.abonados.find((a) => a.identity === abonadoId) : undefined;
  const colorCable = colorElegido ?? yo?.colorCable ?? COLORES_CABLE[0];
  const nombreColor = NOMBRES_COLOR[tonoDeColor(colorCable)];

  const centros = useMemo(() => new Map(LINEAS.map((l) => [l.id, centroClavija(l)])), []);
  const reposo = (linea: LineaId | null): Punto => (linea && centros.get(linea)) || REPISA;

  const [arrastrando, setArrastrando] = useState(false);
  /** El arrastre en curso empezó con el cable enchufado (vista frontal). */
  const [desdeLinea, setDesdeLinea] = useState(false);
  /** `desfase`: punta − puntero. Solo no es cero si se coge la clavija mientras vuelve. */
  const arrastre = useRef<{ id: number; origen: LineaId | null; desfase: Punto } | null>(null);
  const objetivo = useRef<Punto>(reposo(lineaActual));
  const cuerda = useRef<Cuerda>(crearCuerda(REPISA, objetivo.current));
  const [puntos, setPuntos] = useState<Punto[]>(() => cuerda.current.puntos.map((p) => ({ ...p })));
  const [extremo, setExtremo] = useState<Punto>(objetivo.current);
  // El bucle de animación lee el modo de esta ref; se actualiza en cada render.
  const modoRef = useRef<ModoMacho>("repisa");

  // Vuelta a la repisa con muelle (lib/muelle.ts). `vuelta` la avanza el bucle de animación.
  const reducido = useReducedMotion();
  const reducidoRef = useRef(reducido);
  reducidoRef.current = reducido;
  const vuelta = useRef<Vuelta | null>(null);
  /** Al encajar en la repisa suena «desenchufar» (salvo tras un rechazo, que ya sonó). */
  const sonidoAlLlegar = useRef(false);
  const [volviendo, setVolviendo] = useState(false);
  /** Cambia en cada encaje en la repisa para relanzar el «clic» visual. */
  const [clic, setClic] = useState(0);
  const evRef = useRef(ev);
  evRef.current = ev;

  /** Empieza la vuelta desde donde está ahora el final del cable, para que nada salte. */
  function iniciarVuelta(finCable: Punto, conSonido: boolean) {
    const punta = { x: finCable.x, y: finCable.y - PUNTA_A_MUELLE_PX };
    if (Math.hypot(punta.x - PUNTA_REPOSO.x, punta.y - PUNTA_REPOSO.y) < 2) {
      // Ya está en la repisa (p. ej. Enter en una línea llena): nada que recoger.
      cancelarVuelta();
      objetivo.current = REPISA;
      setExtremo(REPISA);
      return;
    }
    vuelta.current = crearVuelta(punta, PUNTA_REPOSO, reducidoRef.current);
    sonidoAlLlegar.current = conSonido;
    objetivo.current = punta;
    setExtremo(punta);
    setVolviendo(true);
  }

  function cancelarVuelta() {
    if (!vuelta.current) return;
    vuelta.current = null;
    setVolviendo(false);
  }

  /** Parpadeo de «comunica» en la lámpara de `linea` durante COMUNICA_MS. */
  function parpadearComunica(linea: LineaId) {
    if (temporizadorComunica.current) clearTimeout(temporizadorComunica.current);
    setComunica(null);
    // Un fotograma sin la clase para que la animación CSS vuelva a empezar si se repite en la misma línea.
    requestAnimationFrame(() => {
      if (!montado.current) return;
      setComunica(linea);
      temporizadorComunica.current = setTimeout(() => setComunica(null), COMUNICA_MS);
    });
  }

  /** Aplica una acción al reductor del enchufe y ejecuta su efecto. */
  function despachar(a: AccionEnchufe) {
    const { estado: nuevo, efecto } = reducirEnchufe(enchufeRef.current, a);
    const linea = enchufeRef.current.linea;
    enchufeRef.current = nuevo;
    setEnchufe(nuevo);
    if (efecto.tipo !== "comunica") return;
    if (process.env.NODE_ENV !== "production") console.info(`La línea ${efecto.linea} comunica: ${efecto.motivo}`);
    // Como el rechazo de suelta.ts: el cable vuelve con el muelle, sin sonido al llegar, y suena «rebote».
    // Si el usuario está arrastrando, el arrastre sigue: solo suena y parpadea.
    if (!arrastre.current) {
      const centro = linea ? centros.get(linea) : undefined;
      iniciarVuelta(finDelCable(centro ?? objetivo.current, centro ? "enchufado" : modoRef.current), false);
    }
    evRef.current.onSonido("rebote");
    parpadearComunica(efecto.linea);
  }

  /** Enchufa el cable propio en `linea` y espera el resultado de onEnchufar. */
  function enchufarEn(linea: LineaId) {
    despachar({ tipo: "enchufar", linea });
    const intento = enchufeRef.current.intento;
    let promesa: Promise<ResultadoEnchufe>;
    try {
      promesa = Promise.resolve(evRef.current.onEnchufar(linea));
    } catch {
      promesa = Promise.resolve({ ok: false, motivo: "conexion" });
    }
    promesa
      .catch((): ResultadoEnchufe => ({ ok: false, motivo: "conexion" }))
      .then((resultado) => {
        if (resultado.ok) {
          marcarYaEnchufo();
          if (montado.current) setYaEnchufo(true);
        }
        if (montado.current) despachar({ tipo: "resultado", intento, linea, resultado });
      });
  }

  // Cada estado nuevo le dice al reductor si ya aparezco en mi línea (o si he desaparecido de ella).
  useEffect(() => {
    despachar({ tipo: "estado", lineaEnEstado: lineaEstado });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estado, lineaEstado]);

  // Fuera del arrastre, el extremo va a la clavija de lineaActual o a la repisa.
  const lineaPrevia = useRef(lineaActual);
  useEffect(() => {
    const previa = lineaPrevia.current;
    lineaPrevia.current = lineaActual;
    if (arrastre.current) return;
    if (lineaActual === null) {
      if (vuelta.current) return; // ya vuelve (soltado lejos o Escape)
      // Desconexión que no viene de un gesto propio: el cable estaba enchufado y vuelve con el muelle.
      const centro = previa ? centros.get(previa) : undefined;
      if (centro && Math.hypot(objetivo.current.x - centro.x, objetivo.current.y - centro.y) < 1) {
        iniciarVuelta(finDelCable(centro, "enchufado"), true);
        return;
      }
    } else {
      cancelarVuelta();
    }
    objetivo.current = reposo(lineaActual);
    setExtremo(objetivo.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lineaActual]);

  // Un único bucle de animación avanza la cuerda: repisa como origen, extremo como final.
  useEffect(() => {
    let raf = 0;
    let ultimo: number | null = null;
    let acumulado = 0;
    const tick = (ahoraMs: number) => {
      if (ultimo === null) ultimo = ahoraMs;
      const dt = Math.min(ahoraMs - ultimo, FOTOGRAMA_MAX_MS);
      acumulado += dt;
      ultimo = ahoraMs;
      // Muelle: avanza con el tiempo real del fotograma, no con el número de fotogramas.
      let holgura = OPCIONES_POR_DEFECTO.holgura;
      const v = vuelta.current;
      if (v) {
        const llego = avanzarVuelta(v, dt);
        holgura += holguraExtra(v.vel); // algo más de comba mientras se recoge
        if (llego) {
          vuelta.current = null;
          objetivo.current = REPISA;
          setVolviendo(false);
          setClic((c) => c + 1);
          if (sonidoAlLlegar.current) evRef.current.onSonido("desenchufar");
        } else {
          objetivo.current = { ...v.pos };
        }
        setExtremo(objetivo.current);
      }
      const opciones = holgura === OPCIONES_POR_DEFECTO.holgura ? OPCIONES_POR_DEFECTO : { ...OPCIONES_POR_DEFECTO, holgura };
      const modoAhora: ModoMacho = vuelta.current ? "volviendo" : v ? "repisa" : modoRef.current;
      const antes = cuerda.current.puntos.map((p) => ({ ...p }));
      while (acumulado >= PASO_CUERDA_MS) {
        pasoCuerda(cuerda.current, REPISA, finDelCable(objetivo.current, modoAhora), opciones);
        acumulado -= PASO_CUERDA_MS;
      }
      const ahora = cuerda.current.puntos;
      const mov = ahora.reduce((m, p, i) => Math.max(m, Math.abs(p.x - antes[i].x), Math.abs(p.y - antes[i].y)), 0);
      if (mov > QUIETO_PX) setPuntos(ahora.map((p) => ({ ...p })));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  /** Aplica la decisión de `manejarSuelta` para un extremo soltado en `punto`. */
  function soltarEn(punto: Punto, origen: LineaId | null, finCable: Punto) {
    cancelarVuelta();
    const r = manejarSuelta(punto, origen, estado, LINEAS);
    switch (r.tipo) {
      case "enchufar":
        if (origen) {
          ev.onDesenchufar(origen);
          ev.onSonido("desenchufar");
        }
        ev.onSonido("enchufar");
        objetivo.current = r.centro;
        enchufarEn(r.linea);
        break;
      case "sin_cambio":
        objetivo.current = reposo(origen);
        break;
      case "desenchufar":
        // Se sale de la línea al momento; el sonido llega al encajar en la repisa.
        if (origen) ev.onDesenchufar(origen);
        despachar({ tipo: "desenchufar" });
        iniciarVuelta(finCable, true);
        return;
      case "rechazado":
        // Línea llena según el estado: mismo aviso de «comunica» que un rechazo del servidor.
        ev.onSonido("rebote");
        parpadearComunica(r.linea);
        if (origen === null) {
          iniciarVuelta(finCable, false);
          return;
        }
        objetivo.current = reposo(origen);
        break;
    }
    setExtremo(objetivo.current);
  }

  /** Puntero → escenario, con las medidas del SVG en este mismo evento. */
  function aTablero(e: EventoPuntero<Element>): Punto {
    const el = e.currentTarget as Element;
    const svg = el instanceof SVGSVGElement ? el : (el as SVGElement).ownerSVGElement;
    return svg ? punteroAEscenario(e, svg) : objetivo.current;
  }

  function empezar(e: EventoPuntero<SVGCircleElement>) {
    if (arrastre.current) return;
    e.preventDefault();
    const svg = e.currentTarget.ownerSVGElement;
    svg?.setPointerCapture?.(e.pointerId);
    const puntero = aTablero(e);
    // Cogida al vuelo: se corta el muelle y la punta sigue al puntero desde donde estaba, sin saltar.
    const alVuelo = vuelta.current !== null;
    const desfase = alVuelo ? { x: objetivo.current.x - puntero.x, y: objetivo.current.y - puntero.y } : { x: 0, y: 0 };
    cancelarVuelta();
    arrastre.current = { id: e.pointerId, origen: lineaActual, desfase };
    // La detección de encaje usa el puntero; en la vista lateral el puntero es la punta.
    objetivo.current = { x: puntero.x + desfase.x, y: puntero.y + desfase.y };
    setExtremo(objetivo.current);
    setDesdeLinea(lineaActual !== null);
    setArrastrando(true);
  }

  function mover(e: EventoPuntero<SVGSVGElement>) {
    const a = arrastre.current;
    if (!a || e.pointerId !== a.id) return;
    const p = aTablero(e);
    objetivo.current = { x: p.x + a.desfase.x, y: p.y + a.desfase.y };
    setExtremo(objetivo.current);
  }

  // Soltar, cancelar o perder la captura terminan igual: con la última posición conocida.
  function terminar(e: EventoPuntero<SVGSVGElement>) {
    const a = arrastre.current;
    if (!a || e.pointerId !== a.id) return;
    // pointerup trae su propia posición: se convierte con las medidas de ahora.
    if (e.type === "pointerup") {
      const p = aTablero(e);
      objetivo.current = { x: p.x + a.desfase.x, y: p.y + a.desfase.y };
    }
    arrastre.current = null;
    setArrastrando(false);
    soltarEn(objetivo.current, a.origen, finDelCable(objetivo.current, modoRef.current));
  }

  function activar(id: LineaId) {
    if (arrastre.current) return;
    const centro = centros.get(id);
    if (centro) soltarEn(centro, lineaActual, finDelCable(objetivo.current, modoRef.current));
  }

  function desenchufarConTeclado() {
    if (arrastre.current || !lineaActual) return;
    ev.onDesenchufar(lineaActual);
    despachar({ tipo: "desenchufar" });
    iniciarVuelta(finDelCable(objetivo.current, "enchufado"), true);
  }

  const enRepisa = !arrastrando && !volviendo && lineaActual === null;
  const modo: ModoMacho = arrastrando
    ? desdeLinea
      ? "frontal"
      : "lateral"
    : volviendo
      ? "volviendo"
      : lineaActual
        ? "enchufado"
        : "repisa";
  modoRef.current = modo;
  const ocupaciones = Object.values(estado.lineas).map((l) => l.abonados.length);
  const partiesActivas = ocupaciones.filter((n) => n > 0).length;
  const abonadosEnLinea = ocupaciones.reduce((a, n) => a + n, 0);
  // Mientras se arrastra el cable no se abre ninguna ficha.
  const lineaFicha = !arrastrando && ficha ? LINEAS.find((l) => l.id === ficha.linea) : undefined;
  const centroFicha = lineaFicha ? centros.get(lineaFicha.id) : undefined;
  const fichaAbierta =
    lineaFicha && centroFicha
      ? { id: lineaFicha.id, columna: lineaFicha.columna, lampara: { x: centroFicha.x, y: centroFicha.y + PUESTO.lampara } }
      : null;
  const nombreLinea = LINEAS.find((l) => l.id === lineaActual)?.nombre;
  const personas: PersonaLinea[] = (lineaActual ? estado.lineas[lineaActual]?.abonados ?? [] : []).map((a) => ({
    identity: a.identity,
    nombre: a.nombre,
    hablando: a.hablando,
    propia: a.identity === abonadoId,
  }));

  return (
    <>
      <svg
        viewBox={`0 0 ${ANCHO_TABLERO} ${ALTO_TABLERO}`}
        preserveAspectRatio="xMidYMid meet"
        className="tablero"
        aria-label={`Centralita de ${nombre}`}
        style={{ touchAction: "none" }}
        onPointerMove={mover}
        onPointerUp={terminar}
        onPointerCancel={terminar}
        onLostPointerCapture={terminar}
      >
        <image href="/figma/fondos/tablero-centro.webp" x={0} y={0} width={ANCHO_TABLERO} height={ALTO_TABLERO} aria-hidden="true" pointerEvents="none" />
        <Reloj />
        <Contadores parties={partiesActivas} abonados={abonadosEnLinea} />
        <Repisa
          nombre={nombre}
          numero={numero === null ? null : formatearNumero(numero)}
          colorCable={colorCable}
          nombreColor={nombreColor}
          indicacion={!brilloMontado ? undefined : "Your cable · connect it to a socket"}
          ayudaVisible={enRepisa && !yaEnchufo}
          lineaConectada={arrastrando ? undefined : nombreLinea}
          personas={personas}
        />
        <Rejilla
          lineas={LINEAS}
          puesto={(linea, centro) => {
            const est = estado.lineas[linea.id];
            const lampara = { x: centro.x, y: centro.y + PUESTO.lampara };
            return (
              <>
                {/* Zona de la lámpara: abre su ficha de abonados. Fuera de la toma para que el doble clic no enchufe. */}
                <circle
                  cx={lampara.x}
                  cy={lampara.y}
                  r={RADIO_LAMPARA}
                  fill="transparent"
                  aria-hidden="true"
                  data-zona-lampara={linea.id}
                  onPointerEnter={(e) => e.pointerType !== "touch" && abrirFicha(linea.id, "raton")}
                  onPointerLeave={(e) => e.pointerType !== "touch" && cerrarFicha("raton", linea.id, CIERRE_FICHA_MS)}
                  onPointerDown={(e) => {
                    if (e.pointerType !== "touch") return;
                    if (ficha?.linea === linea.id && ficha.origen === "toque") cerrarFicha("toque");
                    else abrirFicha(linea.id, "toque");
                  }}
                />
                <Clavija
                linea={linea}
                centro={centro}
                ocupacion={est?.abonados.length ?? 0}
                coloresPilotos={coloresDePilotos(est)}
                lampara={lamparaDeLinea(est)}
                comunica={comunica === linea.id}
                enchufada={!arrastrando && linea.id === lineaActual}
                alActivar={activar}
                alEscape={desenchufarConTeclado}
                alFocoTeclado={(id, foco) => (foco ? abrirFicha(id, "teclado") : cerrarFicha("teclado", id))}
                descritaPor={ficha?.linea === linea.id ? `ficha-${linea.id}` : undefined}
              />
              </>
            );
          }}
        />
        {/* Después de las clavijas para que Tab las recorra primero. */}
        <InterruptorAmbiente x={INTERRUPTOR.x} y={INTERRUPTOR.y} />
        {/* Capas: cable (con sus sombras) → labio del pasacables → clavija macho → agarre.
            El cordón pasa por encima de placas, lámparas y clavijas. Solo el propio, sin eventos. */}
        <Cable puntos={puntos} color={colorCable} />
        <LabioPasacables />
        {brilloMontado && <HaloAyuda visible={enRepisa && !yaEnchufo} />}
        {modo === "repisa" && (
          // La key relanza el «clic» (baja 1,5 px y vuelve) cada vez que encaja tras una vuelta.
          <g key={clic} className={clic > 0 ? "macho-clic" : undefined}>
            <ClavijaMacho vista="lateral" x={PUNTA_REPOSO.x} y={PUNTA_REPOSO.y} />
          </g>
        )}
        {(modo === "lateral" || modo === "volviendo") && <ClavijaMacho vista="lateral" x={extremo.x} y={extremo.y} />}
        {modo === "frontal" && <ClavijaMacho vista="frontal" x={extremo.x} y={extremo.y} arrastrando />}
        {fichaAbierta && (
          <FichaAbonados
            id={`ficha-${fichaAbierta.id}`}
            lampara={fichaAbierta.lampara}
            lado={fichaAbierta.columna >= 2 ? "izquierda" : "derecha"}
            filas={filasFicha(estado.lineas[fichaAbierta.id]?.abonados ?? [], numeros, { identity: abonadoId, numero })}
          />
        )}
        <circle
          cx={enRepisa ? AGARRE_REPOSO.x : extremo.x}
          cy={enRepisa ? AGARRE_REPOSO.y : extremo.y}
          r={enRepisa ? AGARRE_REPOSO.r : RADIO_AGARRE}
          fill="transparent"
          aria-hidden="true"
          data-extremo="true"
          style={{ cursor: arrastrando ? "grabbing" : "grab" }}
          onPointerDown={empezar}
        />
      </svg>
      <p className="solo-lectores" aria-live="polite">
        {comunica
          ? "La línea comunica"
          : nombreLinea
            ? enchufe.fase === "pendiente"
              ? `Conectando con ${nombreLinea}`
              : `Conectado a ${nombreLinea}`
            : "Cable en la repisa"}
      </p>
    </>
  );
}
