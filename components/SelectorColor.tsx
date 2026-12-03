"use client";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { COLORES_CABLE, NOMBRES_COLOR_CABLE } from "@/config/lineas";
import { tonoDeColor } from "./Cable";
import MuestraCordon from "./visual/MuestraCordon";

interface Props {
  /** Color elegido, uno de `COLORES_CABLE`. */
  valor: string;
  onChange: (color: string) => void;
}

const OPCIONES = COLORES_CABLE.map((color, i) => ({ color, nombre: NOMBRES_COLOR_CABLE[i] }));

function indiceDe(color: string): number {
  return Math.max(0, OPCIONES.findIndex((o) => o.color.toLowerCase() === color.toLowerCase()));
}

/**
 * Fila «Tu cable será … · cambiar ▾» de la tarjeta de abonado y su desplegable de cuatro colores.
 * Flechas: mueven la selección. Enter o Espacio: confirman y cierran. Escape o clic fuera: cierran
 * sin cambiar. Al cerrar, el foco vuelve al disparador.
 */
export default function SelectorColor({ valor, onChange }: Props) {
  const idPanel = useId();
  const [abierto, setAbierto] = useState(false);
  const [marcado, setMarcado] = useState(() => indiceDe(valor));
  const raiz = useRef<HTMLDivElement>(null);
  const disparador = useRef<HTMLButtonElement>(null);
  const radios = useRef<(HTMLDivElement | null)[]>([]);
  const elegido = OPCIONES[indiceDe(valor)];

  function cerrar() {
    setAbierto(false);
    disparador.current?.focus();
  }
  function confirmar(i: number) {
    onChange(OPCIONES[i].color);
    cerrar();
  }
  function abrir() {
    setMarcado(indiceDe(valor));
    setAbierto(true);
  }

  // Al abrir, el foco pasa a la opción marcada; al moverse con las flechas, la sigue.
  useEffect(() => {
    if (abierto) radios.current[marcado]?.focus();
  }, [abierto, marcado]);

  // Clic fuera: cierra sin cambiar.
  useEffect(() => {
    if (!abierto) return;
    const alPulsar = (e: PointerEvent) => {
      if (!raiz.current?.contains(e.target as Node)) cerrar();
    };
    document.addEventListener("pointerdown", alPulsar);
    return () => document.removeEventListener("pointerdown", alPulsar);
  }, [abierto]);

  function alTeclear(e: KeyboardEvent<HTMLDivElement>) {
    const n = OPCIONES.length;
    switch (e.key) {
      case "ArrowRight":
      case "ArrowDown":
        setMarcado((m) => (m + 1) % n);
        break;
      case "ArrowLeft":
      case "ArrowUp":
        setMarcado((m) => (m - 1 + n) % n);
        break;
      case "Home":
        setMarcado(0);
        break;
      case "End":
        setMarcado(n - 1);
        break;
      case "Enter":
      case " ":
        confirmar(marcado);
        break;
      case "Escape":
        cerrar();
        break;
      case "Tab":
        setAbierto(false);
        return;
      default:
        return;
    }
    e.preventDefault();
    e.stopPropagation();
  }

  return (
    <div ref={raiz} className="selector-color">
      <button
        ref={disparador}
        type="button"
        className="selector-color-disparador"
        aria-haspopup="true"
        aria-expanded={abierto}
        aria-controls={abierto ? idPanel : undefined}
        onClick={() => (abierto ? cerrar() : abrir())}
      >
        <span className="selector-color-barra" style={{ background: elegido.color }} aria-hidden="true" />
        <span className="selector-color-texto">
          {`Your cable will be ${elegido.nombre}  ·  `}
          <span className="selector-color-cambiar">Change colour ▾</span>
        </span>
      </button>
      {abierto && (
        <div id={idPanel} className="selector-color-panel" onKeyDown={alTeclear}>
          <svg className="selector-color-pico" width={14} height={8} viewBox="0 0 14 8" aria-hidden="true">
            <path d="M0 8 L7 0.5 L14 8" fill="var(--papel)" stroke="var(--laton-base)" strokeWidth={1} />
          </svg>
          <p className="selector-color-titulo" aria-hidden="true">
            Elige el color de tu cable
          </p>
          <div role="radiogroup" aria-label="Color del cable" className="selector-color-opciones">
            {OPCIONES.map((o, i) => (
              <div
                key={o.color}
                ref={(el) => {
                  radios.current[i] = el;
                }}
                role="radio"
                aria-checked={i === marcado}
                tabIndex={i === marcado ? 0 : -1}
                className="selector-color-opcion"
                data-marcado={i === marcado || undefined}
                onClick={() => confirmar(i)}
              >
                <MuestraCordon tono={tonoDeColor(o.color)} marcado={i === marcado} />
                <span className="selector-color-nombre">{o.nombre.charAt(0).toUpperCase() + o.nombre.slice(1)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
