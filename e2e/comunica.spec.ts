import { expect, test, type Page } from "@playwright/test";

// «Comunica»: si onEnchufar falla, el cable vuelve a la repisa y la lámpara parpadea.
// La voz se sustituye por un doble (window.__centralitaPrueba, ver app/page.tsx): no se conecta a LiveKit.

const CLAVIJA_L02 = { x: 640, y: 291 };
const AGARRE_REPOSO = { x: 812, y: 600 };

async function aPagina(page: Page, p: { x: number; y: number }) {
  const caja = (await page.locator("svg.tablero").boundingBox())!;
  const escala = Math.min(caja.width / 1280, caja.height / 800);
  const ox = caja.x + (caja.width - 1280 * escala) / 2;
  const oy = caja.y + (caja.height - 800 * escala) / 2;
  return { x: ox + p.x * escala, y: oy + p.y * escala };
}

async function arrastrar(page: Page, desde: { x: number; y: number }, hasta: { x: number; y: number }) {
  const a = await aPagina(page, desde);
  const b = await aPagina(page, hasta);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(b.x, b.y, { steps: 12 });
  await page.mouse.up();
}

async function entrar(page: Page) {
  await page.goto("/");
  await page.getByLabel("Nombre del abonado").fill("Inés");
  await page.keyboard.press("Enter");
  await expect(page.locator("svg.tablero")).toBeVisible();
}

test("línea llena: mientras espera sigue enchufado y después comunica y vuelve a la repisa", async ({ page }) => {
  await page.addInitScript(() => {
    window.__centralitaPrueba = {
      onEnchufar: () => new Promise((r) => setTimeout(() => r({ ok: false, motivo: "llena" }), 300)),
    };
  });
  await entrar(page);
  await arrastrar(page, AGARRE_REPOSO, CLAVIJA_L02);

  // Pendiente: el cable sigue en la clavija.
  await expect(page.locator('[data-linea="L02"] [data-variante="enchufada"]')).toHaveCount(1);

  // Resultado: comunica en L02 y el cable vuelve.
  await expect(page.locator('[data-linea="L02"] [data-estado="comunica"]')).toHaveCount(1);
  await expect(page.locator(".lampara-comunica")).toHaveCount(1);
  await expect(page.locator("[aria-live=polite]")).toHaveText("La línea comunica");
  await expect(page.locator('[data-variante="enchufada"]')).toHaveCount(0);

  // Al terminar el parpadeo la lámpara vuelve a su estado normal y el cable queda en la repisa.
  await expect(page.locator('[data-estado="comunica"]')).toHaveCount(0, { timeout: 3000 });
  await expect(page.locator("[aria-live=polite]")).toHaveText("Cable en la repisa");
});

test("con éxito: el cable se queda y no hay comunica", async ({ page }) => {
  await page.addInitScript(() => {
    window.__centralitaPrueba = { onEnchufar: () => new Promise((r) => setTimeout(() => r({ ok: true }), 300)) };
  });
  await entrar(page);
  await arrastrar(page, AGARRE_REPOSO, CLAVIJA_L02);
  await expect(page.locator("[aria-live=polite]")).toHaveText("Conectado a Línea de Gran Vía");
  await expect(page.locator('[data-linea="L02"] [data-variante="enchufada"]')).toHaveCount(1);
  await expect(page.locator('[data-estado="comunica"]')).toHaveCount(0);
});
