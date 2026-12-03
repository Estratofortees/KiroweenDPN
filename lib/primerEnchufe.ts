// Flag de sesión «yaEnchufoAlgunaVez»: mientras no se enchufa el cable por primera vez, la clavija de la
// repisa brilla y muestra la ayuda. Lógica pura: recibe el almacén, así se prueba sin navegador.

export const CLAVE_YA_ENCHUFO = "yaEnchufoAlgunaVez";

/** Lo mínimo que se usa de `sessionStorage`. */
export type Almacen = Pick<Storage, "getItem" | "setItem">;

/** `sessionStorage` si el navegador lo deja usar (puede lanzar en modo privado o con cookies bloqueadas). */
export function almacenDeSesion(): Almacen | null {
  try {
    return typeof window !== "undefined" ? window.sessionStorage : null;
  } catch {
    return null;
  }
}

/** true si en esta sesión ya hubo un enchufe correcto. Sin almacén o con error, false. */
export function yaEnchufoAlgunaVez(almacen: Almacen | null = almacenDeSesion()): boolean {
  try {
    return almacen?.getItem(CLAVE_YA_ENCHUFO) === "true";
  } catch {
    return false;
  }
}

/** Anota el primer enchufe correcto. Si no se puede guardar, no pasa nada: solo se vuelve a ver la ayuda. */
export function marcarYaEnchufo(almacen: Almacen | null = almacenDeSesion()): void {
  try {
    almacen?.setItem(CLAVE_YA_ENCHUFO, "true");
  } catch {
    /* sin almacenamiento */
  }
}
