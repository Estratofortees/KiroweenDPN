"use client";
import { useEffect, useMemo, useRef, useState, type PointerEvent as EventoPuntero } from "react";
import { COLORES_CABLE, LINEAS } from "@/config/lineas";
import {
  ALTO_TABLERO,
  ANCHO_TABLERO,
  centroClavija,
  convertirCoordenadas,
  crearCuerda,
  pasoCuerda,
  PASO_CUERDA_MS,
  type Cuerda,
} from "@/lib/cuerda";
import { lamparaDeLinea, pilotosDeLinea } from "@/lib/estado";
import { manejarSuelta } from "@/lib/suelta";
import type { EstadoTablero, EventosTablero, LineaId, Punto } from "@/lib/tipos";
import Cable, { tonoDeColor } from "./Cable";
import type { ColorCable } from "./visual/CableTrenzado";
import Clavija from "./Clavija";
import InterruptorAmbiente from "./InterruptorAmbiente";
import Reloj from "./Reloj";
import ClavijaMacho, { MACHO } from "./visual/ClavijaMacho";
import Contadores from "./visual/Contadores";
import Repisa, { LabioPasacables, type PersonaLinea } from "./visual/Repisa";
import Rejilla from "./visual/Rejilla";
import { INTERRUPTOR, PASACABLES } from "./visual/geometriaPuesto";

export const NOOP_EVENTOS: EventosTablero = {
  onEnchufar: () => undefined,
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
/** Número de la tarjeta de abonado: el mismo «Nº 07» que trae pintado fondos/tarjeta.png. */
const NUMERO_ABONADO = "07";
/** En `clavija/enchufada.png` el muelle acaba 26 px por debajo del centro: el cable sale de ahí. */
const MUELLE_ENCHUFADA_PX = 26;
const QUIETO_PX = 0.02; // por debajo de este movimiento por fotograma no se vuelve a pintar el cable

/**
 * Cómo se ve tu clavija macho:
 * - repisa: de pie en el pasacables (vista lateral).
 * - lateral: arrastrando un cable que estaba en la repisa; cuelga de la mano por la punta.
 * - frontal: arrastrando un cable que estaba enchufado; se ve el casquillo de frente.
 * - enchufado: no se dibuja (ya está en clavija/enchufada.png).
 */
type ModoMacho = "repisa" | "lateral" | "frontal" | "enchufado";

/** Punto donde empalma el cable según el modo. `p` es el puntero (arrastrando) o el centro de la clavija (enchufado). */
function finDelCable(p: Punto, modo: ModoMacho): Punto {
  switch (modo) {
    case "repisa":
      return FIN_CABLE_REPOSO;
    case "lateral":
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

const NOMBRES_COLOR: Record<ColorCable, string> = { granate: "granate", verde: "verde botella", azul: "azul marino", mostaza: "mostaza" };

export default function Tablero({ nombre, estado, eventos, abonadoId, colorCable: colorElegido }: TableroProps) {
  const ev: EventosTablero = { ...NOOP_EVENTOS, ...eventos };

  // lineaActual sale de `estado`. Tras una acción propia se adelanta (optimista) hasta que llega un estado nuevo.
  const lineaEstado = lineaDeAbonado(estado, abonadoId);
  const [optimista, setOptimista] = useState<{ linea: LineaId | null } | null>(null);
  useEffect(() => setOptimista(null), [estado]);
  const lineaActual = optimista ? optimista.linea : lineaEstado;

  const yo = lineaEstado ? estado.lineas[lineaEstado]?.abonados.find((a) => a.identity === abonadoId) : undefined;
  const colorCable = colorElegido ?? yo?.colorCable ?? COLORES_CABLE[0];
  const nombreColor = NOMBRES_COLOR[tonoDeColor(colorCable)];

  const centros = useMemo(() => new Map(LINEAS.map((l) => [l.id, centroClavija(l)])), []);
  const reposo = (linea: LineaId | null): Punto => (linea && centros.get(linea)) || REPISA;

  const [arrastrando, setArrastrando] = useState(false);
  /** El arrastre en curso empezó con el cable enchufado (vista frontal). */
  const [desdeLinea, setDesdeLinea] = useState(false);
  const arrastre = useRef<{ id: number; origen: LineaId | null } | null>(null);
  const objetivo = useRef<Punto>(reposo(lineaActual));
  const cuerda = useRef<Cuerda>(crearCuerda(REPISA, objetivo.current));
  const [puntos, setPuntos] = useState<Punto[]>(() => cuerda.current.puntos.map((p) => ({ ...p })));
  const [extremo, setExtremo] = useState<Punto>(objetivo.current);
  // El bucle de animación lee el modo de esta ref; se actualiza en cada render.
  const modoRef = useRef<ModoMacho>("repisa");

  // Fuera del arrastre, el extremo va a la clavija de lineaActual o a la repisa.
  useEffect(() => {
    if (arrastre.current) return;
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
      acumulado += Math.min(ahoraMs - ultimo, 100);
      ultimo = ahoraMs;
      const antes = cuerda.current.puntos.map((p) => ({ ...p }));
      while (acumulado >= PASO_CUERDA_MS) {
        pasoCuerda(cuerda.current, REPISA, finDelCable(objetivo.current, modoRef.current));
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
  function soltarEn(punto: Punto, origen: LineaId | null) {
    const r = manejarSuelta(punto, origen, estado, LINEAS);
    switch (r.tipo) {
      case "enchufar":
        if (origen) {
          ev.onDesenchufar(origen);
          ev.onSonido("desenchufar");
        }
        ev.onEnchufar(r.linea);
        ev.onSonido("enchufar");
        setOptimista({ linea: r.linea });
        objetivo.current = r.centro;
        break;
      case "sin_cambio":
        objetivo.current = reposo(origen);
        break;
      case "desenchufar":
        if (origen) {
          ev.onDesenchufar(origen);
          ev.onSonido("desenchufar");
        }
        setOptimista({ linea: null });
        objetivo.current = REPISA;
        break;
      case "rechazado":
        ev.onSonido("rebote");
        objetivo.current = reposo(origen);
        break;
    }
    setExtremo(objetivo.current);
  }

  function aTablero(e: EventoPuntero<Element>): Punto {
    const svg = (e.currentTarget as Element).closest("svg");
    if (!svg) return objetivo.current;
    // Con preserveAspectRatio "meet" la Escena no ocupa todo el SVG: se usa el rectángulo
    // donde se dibuja de verdad (matriz de pantalla), no la caja del elemento.
    const m = svg.getScreenCTM();
    const zona = m
      ? new DOMRect(m.e, m.f, ANCHO_TABLERO * m.a, ALTO_TABLERO * m.d)
      : svg.getBoundingClientRect();
    return convertirCoordenadas(e, zona, ANCHO_TABLERO, ALTO_TABLERO);
  }

  function empezar(e: EventoPuntero<SVGCircleElement>) {
    if (arrastre.current) return;
    e.preventDefault();
    const svg = e.currentTarget.ownerSVGElement;
    svg?.setPointerCapture?.(e.pointerId);
    arrastre.current = { id: e.pointerId, origen: lineaActual };
    // La detección de encaje usa el puntero; en la vista lateral el puntero es la punta.
    objetivo.current = aTablero(e);
    setExtremo(objetivo.current);
    setDesdeLinea(lineaActual !== null);
    setArrastrando(true);
  }

  function mover(e: EventoPuntero<SVGSVGElement>) {
    if (!arrastre.current || e.pointerId !== arrastre.current.id) return;
    objetivo.current = aTablero(e);
    setExtremo(objetivo.current);
  }

  // Soltar, cancelar o perder la captura terminan igual: con la última posición conocida.
  function terminar(e: EventoPuntero<SVGSVGElement>) {
    const a = arrastre.current;
    if (!a || e.pointerId !== a.id) return;
    arrastre.current = null;
    setArrastrando(false);
    soltarEn(objetivo.current, a.origen);
  }

  function activar(id: LineaId) {
    if (arrastre.current) return;
    const centro = centros.get(id);
    if (centro) soltarEn(centro, lineaActual);
  }

  function desenchufarConTeclado() {
    if (arrastre.current || !lineaActual) return;
    ev.onDesenchufar(lineaActual);
    ev.onSonido("desenchufar");
    setOptimista({ linea: null });
    objetivo.current = REPISA;
    setExtremo(REPISA);
  }

  const enRepisa = !arrastrando && lineaActual === null;
  const modo: ModoMacho = arrastrando ? (desdeLinea ? "frontal" : "lateral") : lineaActual ? "enchufado" : "repisa";
  modoRef.current = modo;
  const ocupaciones = Object.values(estado.lineas).map((l) => l.abonados.length);
  const partiesActivas = ocupaciones.filter((n) => n > 0).length;
  const abonadosEnLinea = ocupaciones.reduce((a, n) => a + n, 0);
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
        style={{ touchAction: "none" }}
        onPointerMove={mover}
        onPointerUp={terminar}
        onPointerCancel={terminar}
        onLostPointerCapture={terminar}
      >
        <title>{`Centralita de ${nombre}`}</title>
        <rect width={ANCHO_TABLERO} height={ALTO_TABLERO} fill="var(--fondo-escena)" aria-hidden="true" />
        <image href="/figma/fondos/tablero.png" x={0} y={0} width={ANCHO_TABLERO} height={ALTO_TABLERO} aria-hidden="true" pointerEvents="none" />
        <Reloj />
        <Contadores parties={partiesActivas} abonados={abonadosEnLinea} />
        <Repisa
          nombre={nombre}
          numero={NUMERO_ABONADO}
          colorCable={colorCable}
          nombreColor={nombreColor}
          indicacion={enRepisa ? "Tu cable · arrástralo a una clavija" : undefined}
          lineaConectada={arrastrando ? undefined : nombreLinea}
          personas={personas}
        />
        <Rejilla
          lineas={LINEAS}
          puesto={(linea, centro) => {
            const est = estado.lineas[linea.id];
            return (
              <Clavija
                linea={linea}
                centro={centro}
                ocupacion={est?.abonados.length ?? 0}
                pilotos={pilotosDeLinea(est)}
                lampara={lamparaDeLinea(est)}
                enchufada={!arrastrando && linea.id === lineaActual}
                alActivar={activar}
                alEscape={desenchufarConTeclado}
              />
            );
          }}
        />
        {/* Después de las clavijas para que Tab las recorra primero. */}
        <InterruptorAmbiente x={INTERRUPTOR.x} y={INTERRUPTOR.y} />
        {/* Capas: cable (con sus sombras) → labio del pasacables → clavija macho → agarre.
            El cordón pasa por encima de placas, lámparas y clavijas. Solo el propio, sin eventos. */}
        <Cable puntos={puntos} color={colorCable} />
        <LabioPasacables />
        {modo === "repisa" && <ClavijaMacho vista="lateral" x={PUNTA_REPOSO.x} y={PUNTA_REPOSO.y} halo />}
        {modo === "lateral" && <ClavijaMacho vista="lateral" x={extremo.x} y={extremo.y} />}
        {modo === "frontal" && <ClavijaMacho vista="frontal" x={extremo.x} y={extremo.y} arrastrando />}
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
        {nombreLinea ? `Conectado a ${nombreLinea}` : "Cable en la repisa"}
      </p>
    </>
  );
}
