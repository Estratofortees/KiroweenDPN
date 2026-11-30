import type { ReactNode } from "react";
import { IBM_Plex_Sans, Playfair_Display, Special_Elite } from "next/font/google";
import "@/styles/tokens.css";
import "@/styles/animaciones.css";
import "@/styles/tarjeta.css";
import "@/styles/tablero.css";

const playfair = Playfair_Display({ subsets: ["latin"], weight: ["400", "600", "700"], style: ["normal", "italic"], variable: "--font-playfair", display: "swap" });
const specialElite = Special_Elite({ subsets: ["latin"], weight: "400", variable: "--font-special-elite", display: "swap" });
const plex = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-plex", display: "swap" });

export const metadata = { title: "Centralita" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es" className={`${playfair.variable} ${specialElite.variable} ${plex.variable}`}>
      <body style={{ margin: 0, background: "var(--fondo-escena)", fontFamily: "var(--fuente-texto)" }}>{children}</body>
    </html>
  );
}
