import { useId } from "react";

/** Esquina de latón envejecido con tornillo de cabeza ranurada, 28×28 (la esquina superior izquierda; el resto se gira con CSS). */
function EsquinaLaton({ clase }: { clase: string }) {
  const uid = useId().replace(/:/g, "");
  const cuerpo = `esq-cuerpo-${uid}`;
  const pat = `esq-patina-${uid}`;
  const tornillo = `esq-tornillo-${uid}`;
  return (
    <svg className={`soporte-esquina ${clase}`} viewBox="0 0 28 28" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={cuerpo} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: "var(--laton-gastado)" }} />
          <stop offset="0.5" style={{ stopColor: "var(--laton-base)" }} />
          <stop offset="1" style={{ stopColor: "var(--laton-oscuro)" }} />
        </linearGradient>
        <radialGradient id={pat} cx="50%" cy="50%" r="50%">
          <stop offset="0" style={{ stopColor: "var(--laton-patina)", stopOpacity: 0.7 }} />
          <stop offset="1" style={{ stopColor: "var(--laton-patina)", stopOpacity: 0 }} />
        </radialGradient>
        <radialGradient id={tornillo} cx="35%" cy="30%" r="75%">
          <stop offset="0" style={{ stopColor: "var(--laton-gastado)" }} />
          <stop offset="1" style={{ stopColor: "var(--laton-oscuro)" }} />
        </radialGradient>
      </defs>
      <path d="M0 0H28L0 28Z" fill="rgba(0,0,0,0.5)" transform="translate(1 1.5)" />
      <path d="M0 0H28L0 28Z" fill={`url(#${cuerpo})`} />
      {/* Pátina: se acumula en los huecos, junto a la diagonal y alrededor del tornillo */}
      <ellipse cx="17" cy="13" rx="9" ry="3.5" fill={`url(#${pat})`} transform="rotate(-45 17 13)" />
      <circle cx="7.5" cy="7.5" r="6.5" fill={`url(#${pat})`} />
      {/* Cantos gastados: brillo del uso en los dos catetos y en el filo de la diagonal */}
      <path d="M0.5 0.5H27" fill="none" stroke="var(--laton-gastado)" strokeWidth="1" strokeLinecap="round" opacity="0.85" />
      <path d="M0.5 0.5V27" fill="none" stroke="var(--laton-gastado)" strokeWidth="1" strokeLinecap="round" opacity="0.6" />
      <path d="M27.4 1L1 27.4" fill="none" stroke="var(--laton-borde)" strokeWidth="0.9" opacity="0.8" />
      <path d="M13 17.5L8.5 22" fill="none" stroke="var(--laton-gastado)" strokeWidth="0.8" strokeLinecap="round" opacity="0.5" />
      {/* Tornillo */}
      <circle cx="7.5" cy="7.5" r="3.4" fill="var(--laton-borde)" />
      <circle cx="7.5" cy="7.5" r="2.7" fill={`url(#${tornillo})`} />
      <path d="M5.8 9.2L9.2 5.8" stroke="var(--tinta-laton)" strokeWidth="1" strokeLinecap="round" />
    </svg>
  );
}

/** Tabla de nogal con veta, bisel y sombra interior (ver .soporte-tarjeta) con cuatro esquinas de latón viejo. */
export default function SoporteTarjeta() {
  return (
    <div className="soporte-tarjeta" aria-hidden="true">
      <EsquinaLaton clase="soporte-esquina--ai" />
      <EsquinaLaton clase="soporte-esquina--ad" />
      <EsquinaLaton clase="soporte-esquina--bi" />
      <EsquinaLaton clase="soporte-esquina--bd" />
    </div>
  );
}
