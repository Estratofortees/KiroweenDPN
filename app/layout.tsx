import type { ReactNode } from "react";
import localFont from "next/font/local";
import "@/styles/tokens.css";
import "@/styles/animaciones.css";
import "@/styles/tarjeta.css";
import "@/styles/tablero.css";

// Fuentes de Google Fonts guardadas en public/fuentes (subconjunto latino, fuentes variables).
// Con next/font/google el build descargaba las fuentes en cada compilación y fallaba a veces
// ("Cannot read properties of null (reading '1')"); en local no depende de la red.
const playfair = localFont({
  src: [
    { path: "../public/fuentes/playfair-display.woff2", weight: "400 900", style: "normal" },
    { path: "../public/fuentes/playfair-display-italic.woff2", weight: "400 900", style: "italic" },
  ],
  variable: "--font-playfair",
  display: "swap",
});
const specialElite = localFont({
  src: [{ path: "../public/fuentes/special-elite.woff2", weight: "400", style: "normal" }],
  variable: "--font-special-elite",
  display: "swap",
});
const plex = localFont({
  src: [{ path: "../public/fuentes/ibm-plex-sans.woff2", weight: "100 700", style: "normal" }],
  variable: "--font-plex",
  display: "swap",
});

export const metadata = { title: "Centralita" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es" className={`${playfair.variable} ${specialElite.variable} ${plex.variable}`}>
      <body style={{ margin: 0, background: "var(--fondo-escena)", fontFamily: "var(--fuente-texto)" }}>{children}</body>
    </html>
  );
}
