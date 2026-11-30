"use client";
import { useState, type FocusEvent } from "react";

/**
 * Foco de teclado para piezas SVG que dibujan su propio anillo de latón.
 * Solo cuenta como visible si el navegador lo marcaría con :focus-visible (no al hacer clic).
 */
export default function useFocoVisible() {
  const [foco, setFoco] = useState(false);
  return {
    foco,
    alFoco: (e: FocusEvent<Element>) => {
      let visible = true;
      try {
        visible = e.currentTarget.matches(":focus-visible");
      } catch {
        /* navegador sin :focus-visible: se muestra siempre */
      }
      setFoco(visible);
    },
    alPerderFoco: () => setFoco(false),
  };
}
