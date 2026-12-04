import { expect, test, type Page } from "@playwright/test";

// Sin LiveKit en los tests: la página usa un doble de la voz que enchufa siempre con éxito (app/page.tsx).
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.__centralitaPrueba = {};
  });
});

// Pantalla completa y encaje a cualquier tamaño de ventana.
// Los puntos de pantalla se sacan del DOM (centro de la imagen de cada clavija y del círculo de
// agarre), no de la misma fórmula que usa la app, para que el test no se dé la razón a sí mismo.

const TAMANOS = [
  [1280, 800],
  [1440, 900],
  [1920, 1080],
  [1024, 768],
  [2560, 1080],
] as const;
const LINEAS = ["L01", "L02", "L03", "L04", "L05", "L06"];

async function entrar(page: Page) {
  await page.goto("/");
  await page.getByLabel("Member's name").fill("Inés");
  await page.keyboard.press("Enter");
  await expect(page.locator("svg.tablero")).toBeVisible();
}

async function centroDe(page: Page, selector: string) {
  const caja = (await page.locator(selector).first().boundingBox())!;
  return { x: caja.x + caja.width / 2, y: caja.y + caja.height / 2 };
}

/** Punto del escenario en pantalla, con la matriz del propio SVG. */
async function escenarioAPagina(page: Page, p: { x: number; y: number }) {
  return page.locator("svg.tablero").evaluate((svg, q) => {
    const m = (svg as SVGSVGElement).getScreenCTM()!;
    return { x: m.a * q.x + m.e, y: m.d * q.y + m.f };
  }, p);
}

async function arrastrar(page: Page, desde: { x: number; y: number }, hasta: { x: number; y: number }) {
  await page.mouse.move(desde.x, desde.y);
  await page.mouse.down();
  await page.mouse.move(hasta.x, hasta.y, { steps: 12 });
  await page.mouse.up();
}

/** Enchufa en cada una de las 6 clavijas desde la repisa y vuelve a soltarlo fuera. */
async function recorrerClavijas(page: Page) {
  for (const id of LINEAS) {
    const agarre = await centroDe(page, '[data-extremo="true"]');
    const clavija = await centroDe(page, `[data-linea="${id}"] [data-variante] image`);
    await arrastrar(page, agarre, clavija);
    await expect(page.locator(`[data-linea="${id}"] [data-variante="enchufada"]`), `enchufado en ${id}`).toHaveCount(1);
    await expect(page.locator('[data-variante="enchufada"]')).toHaveCount(1);
    // Soltar en un hueco del panel, lejos de todas las clavijas: vuelve a la repisa.
    const fuera = await escenarioAPagina(page, { x: 467, y: 411 });
    await arrastrar(page, await centroDe(page, '[data-extremo="true"]'), fuera);
    await expect(page.locator('[data-variante="enchufada"]')).toHaveCount(0);
  }
}

/** Sin barras de desplazamiento y con el ambiente cubriendo toda la ventana. */
async function comprobarASangre(page: Page, ancho: number, alto: number, selector: string, imagen: string) {
  const m = await page.evaluate(
    ({ selector }) => {
      const el = document.querySelector(selector)!;
      const r = el.getBoundingClientRect();
      return {
        scrollW: document.documentElement.scrollWidth,
        scrollH: document.documentElement.scrollHeight,
        caja: [r.left, r.top, r.width, r.height],
        fondo: getComputedStyle(el).backgroundImage,
        tamano: getComputedStyle(el).backgroundSize,
        rectFondo: document.querySelectorAll('svg.tablero > rect[fill="var(--fondo-escena)"]').length,
      };
    },
    { selector },
  );
  expect(m.scrollW).toBeLessThanOrEqual(ancho);
  expect(m.scrollH).toBeLessThanOrEqual(alto);
  expect(m.caja).toEqual([0, 0, ancho, alto]);
  expect(m.fondo).toContain(imagen);
  // El tablero tiene varias capas de fondo (velo, foto de la sala y ambiente): todas a sangre.
  expect(m.tamano.split(",").map((t) => t.trim())).toEqual(m.tamano.split(",").map(() => "cover"));
  expect(m.rectFondo).toBe(0);
}

for (const [i, [ancho, alto]] of TAMANOS.entries()) {
  const [ancho2, alto2] = TAMANOS[(i + 1) % TAMANOS.length];
  test(`a ${ancho}×${alto} (y luego ${ancho2}×${alto2} sin recargar) el cable entra en la clavija apuntada`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: alto });
    await page.goto("/");
    await comprobarASangre(page, ancho, alto, ".escena-tarjeta", "/figma/fondos/tarjeta-ambiente.webp");
    await page.screenshot({ path: `test-results/sangre-tarjeta-${ancho}x${alto}.png` });

    await entrar(page);
    await comprobarASangre(page, ancho, alto, ".escena", "/figma/fondos/tablero-ambiente.webp");
    await page.screenshot({ path: `test-results/sangre-tablero-${ancho}x${alto}.png` });
    await recorrerClavijas(page);

    await page.setViewportSize({ width: ancho2, height: alto2 });
    await comprobarASangre(page, ancho2, alto2, ".escena", "/figma/fondos/tablero-ambiente.webp");
    await recorrerClavijas(page);
  });
}
