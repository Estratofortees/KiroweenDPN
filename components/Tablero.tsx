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
  type Cuerda,
} from "@/lib/cuerda";
import { lamparaDeLinea, pilotosDeLinea } from "@/lib/estado";
import { manejarSuelta } from "@/lib/suelta";
import type { EstadoTablero, EventosTablero, LineaId, Punto } from "@/lib/tipos";
import Cable, { tonoDeColor } from "./Cable";
import Clavija from "./Clavija";
import InterruptorAmbiente from "./InterruptorAmbiente";
import useReducedMotion from "./useReducedMotion";
import Cabecera from "./visual/Cabecera";
import ClavijaMacho from "./visual/ClavijaMacho";
import PanelMadera from "./visual/PanelMadera";
import Repisa, { LabioPasacables } from "./visual/Repisa";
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
}

const REPISA: Punto = { x: PASACABLES.x, y: PASACABLES.y };
const RADIO_AGARRE = 22;
const QUIETO_PX = 0.02; // por debajo de este movimiento por fotograma no se vuelve a pintar el cable

/** Línea en la que aparece el abonado según `estado`, o null. */
export function lineaDeAbonado(estado: EstadoTablero, abonadoId: string): LineaId | null {
  for (const [id, linea] of Object.entries(estado.lineas)) {
    if (linea.abonados.some((a) => a.identity === abonadoId)) return id;
  }
  return null;
}

const NOMBRES_COLOR: Record<string, string> = { granate: "granate", verde: "verde", azul: "azul", mostaza: "mostaza" };

export default function Tablero({ nombre, estado, eventos, abonadoId }: TableroProps) {
  const ev: EventosTablero = { ...NOOP_EVENTOS, ...eventos };
  const reducido = useReducedMotion();

  // lineaActual sale de `estado`. Tras una acción propia se adelanta (optimista) hasta que llega un estado nuevo.
  const lineaEstado = lineaDeAbonado(estado, abonadoId);
  const [optimista, setOptimista] = useState<{ linea: LineaId | null } | null>(null);
  useEffect(() => setOptimista(null), [estado]);
  const lineaActual = optimista ? optimista.linea : lineaEstado;

  const yo = lineaEstado ? estado.lineas[lineaEstado]?.abonados.find((a) => a.identity === abonadoId) : undefined;
  const colorCable = yo?.colorCable ?? COLORES_CABLE[0];
  const nombreColor = NOMBRES_COLOR[tonoDeColor(colorCable)];

  const centros = useMemo(() => new Map(LINEAS.map((l) => [l.id, centroClavija(l)])), []);
  const reposo = (linea: LineaId | null): Punto => (linea && centros.get(linea)) || REPISA;

  const [arrastrando, setArrastrando] = useState(false);
  const arrastre = useRef<{ id: number; origen: LineaId | null } | null>(null);
  const objetivo = useRef<Punto>(reposo(lineaActual));
  const cuerda = useRef<Cuerda>(crearCuerda(REPISA, objetivo.current));
  const [puntos, setPuntos] = useState<Punto[]>(() => cuerda.current.puntos.map((p) => ({ ...p })));
  const [extremo, setExtremo] = useState<Punto>(objetivo.current);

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
    const tick = () => {
      const antes = cuerda.current.puntos.map((p) => ({ ...p }));
      pasoCuerda(cuerda.current, REPISA, objetivo.current);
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
  const nombreLinea = LINEAS.find((l) => l.id === lineaActual)?.nombre;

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
        <Cabecera />
        <PanelMadera />
        <Repisa
          nombre={nombre}
          colorCable={colorCable}
          nombreColor={nombreColor}
          indicacion={enRepisa ? "Tu cable · arrástralo a una clavija" : undefined}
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
        >
          {/* El cordón va por delante del panel y por detrás de las placas. Solo el propio. */}
          {!enRepisa && <Cable puntos={puntos} color={colorCable} reducido={reducido} enReposo={!arrastrando} />}
          <LabioPasacables />
          {(arrastrando || enRepisa) && <ClavijaMacho x={extremo.x} y={extremo.y} enReposo={enRepisa} arrastrando={arrastrando} />}
          <circle
            cx={extremo.x}
            cy={enRepisa ? extremo.y - 30 : extremo.y}
            r={enRepisa ? RADIO_AGARRE + 10 : RADIO_AGARRE}
            fill="transparent"
            aria-hidden="true"
            data-extremo="true"
            style={{ cursor: arrastrando ? "grabbing" : "grab" }}
            onPointerDown={empezar}
          />
        </Rejilla>
        {/* Después de las clavijas para que Tab las recorra primero. */}
        <InterruptorAmbiente x={INTERRUPTOR.x} y={INTERRUPTOR.y} />
      </svg>
      <p className="solo-lectores" aria-live="polite">
        {nombreLinea ? `Conectado a ${nombreLinea}` : "Cable en la repisa"}
      </p>
    </>
  );
}
