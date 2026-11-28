import type { ReactNode } from "react";
import "@/styles/tokens.css";

export const metadata = { title: "Centralita" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body style={{ margin: 0, background: "var(--color-nogal)" }}>{children}</body>
    </html>
  );
}
