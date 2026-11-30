import { defineConfig } from "@playwright/test";

// Usa el Chrome instalado en el equipo (channel "chrome"); no descarga navegadores.
export default defineConfig({
  testDir: "e2e",
  // Un solo worker: varios Chrome con filtros SVG a la vez saturan la máquina y dan falsos fallos.
  workers: 1,
  timeout: 60_000,
  use: { baseURL: "http://localhost:3100", channel: "chrome" },
  webServer: {
    command: "npx next build && npx next start -p 3100",
    env: { NEXT_DIST_DIR: ".next-e2e" },
    url: "http://localhost:3100",
    reuseExistingServer: true,
    timeout: 240_000,
  },
});
