import type { LineaId, MotivoEnchufe, ResultadoEnchufe } from "./tipos";

// Decide qué hace el tablero con su propio cable ante un gesto, un resultado de onEnchufar
// o un EstadoTablero nuevo. Lógica pura: sin React ni DOM.

export type FaseEnchufe =
  | "libre" // cable en la repisa (o volviendo)
  | "pendiente" // enchufado en el tablero, esperando la promesa de onEnchufar
  | "confirmada"; // la promesa ha dado ok

export interface EstadoEnchufe {
  linea: LineaId | null; // línea donde el tablero dibuja el cable
  fase: FaseEnchufe;
  intento: number; // sube con cada gesto; un resultado con otro número es viejo
  vista: boolean; // el usuario ya ha aparecido en `linea` dentro de EstadoTablero
}

export type AccionEnchufe =
  | { tipo: "enchufar"; linea: LineaId }
  | { tipo: "desenchufar" }
  | { tipo: "resultado"; intento: number; linea: LineaId; resultado: ResultadoEnchufe }
  | { tipo: "estado"; lineaEnEstado: LineaId | null };

/** "comunica": devolver el cable, sonar "rebote" y parpadear la lámpara de `linea`. */
export type EfectoEnchufe = { tipo: "ninguno" } | { tipo: "comunica"; linea: LineaId; motivo: MotivoEnchufe };

export const ENCHUFE_INICIAL: EstadoEnchufe = { linea: null, fase: "libre", intento: 0, vista: false };
export const COMUNICA_MS = 1200; // duración del parpadeo de «comunica»

const NADA: EfectoEnchufe = { tipo: "ninguno" };

export function reducirEnchufe(s: EstadoEnchufe, a: AccionEnchufe): { estado: EstadoEnchufe; efecto: EfectoEnchufe } {
  switch (a.tipo) {
    case "enchufar": // gesto propio: el cable queda enchufado mientras se espera
      return { estado: { linea: a.linea, fase: "pendiente", intento: s.intento + 1, vista: false }, efecto: NADA };

    case "desenchufar": // gesto propio: invalida cualquier resultado pendiente
      return { estado: { linea: null, fase: "libre", intento: s.intento + 1, vista: false }, efecto: NADA };

    case "resultado": {
      // Viejo: el usuario ya ha desenchufado o cambiado de línea.
      if (a.intento !== s.intento || s.fase !== "pendiente" || a.linea !== s.linea) return { estado: s, efecto: NADA };
      if (a.resultado.ok) return { estado: { ...s, fase: "confirmada" }, efecto: NADA };
      return {
        estado: { linea: null, fase: "libre", intento: s.intento, vista: false },
        efecto: { tipo: "comunica", linea: a.linea, motivo: a.resultado.motivo },
      };
    }

    case "estado": {
      const aqui = s.linea !== null && a.lineaEnEstado === s.linea;
      // Sin ningún gesto todavía y el estado me pone en una línea (pantallas de prueba sin voz): se adopta.
      if (s.intento === 0 && s.linea === null && a.lineaEnEstado !== null) {
        return { estado: { linea: a.lineaEnEstado, fase: "confirmada", intento: s.intento, vista: true }, efecto: NADA };
      }
      // Corte posterior: estaba confirmada, ya me había visto y he desaparecido.
      if (s.fase === "confirmada" && s.vista && !aqui && s.linea !== null) {
        return {
          estado: { linea: null, fase: "libre", intento: s.intento + 1, vista: false },
          efecto: { tipo: "comunica", linea: s.linea, motivo: "conexion" },
        };
      }
      // Pendiente o confirmada sin ver todavía: solo se apunta si ya aparezco. Nunca se suelta el cable.
      return { estado: aqui && !s.vista ? { ...s, vista: true } : s, efecto: NADA };
    }
  }
}
