import { expect, test, type Page } from "@playwright/test";

// Sin LiveKit en los tests: la página usa un doble de la voz que enchufa siempre con éxito (app/page.tsx).
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.__centralitaPrueba = {};
  });
});

// Centros de clavija en el lienzo 1280×800 (lib/cuerda.ts) y boca del pasacables.
const CLAVIJA_L01 = { x: 295, y: 291 };
const CLAVIJA_L05 = { x: 640, y: 531 };
const AGARRE_REPOSO = { x: 812, y: 600 };

async function entrar(page: Page, nombre = "Inés") {
  await page.goto("/");
  await page.getByLabel("Nombre del abonado").fill(`  ${nombre}  `);
  await page.keyboard.press("Enter");
  await expect(page.locator("svg.tablero")).toBeVisible();
}

/** Pasa de coordenadas del lienzo a coordenadas de la página. */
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

test("la tarjeta recorta el nombre y entra con Enter", async ({ page }) => {
  await entrar(page);
  await expect(page.locator("svg.tablero")).toHaveAttribute("aria-label", "Centralita de Inés");
  // Sin tooltips nativos: ni <title> en el SVG ni atributos title.
  await expect(page.locator("svg.tablero title, [title]")).toHaveCount(0);
});
test("el número de abonado tiene dos cifras y se mantiene en la repisa y al recargar", async ({ page }) => {
  await page.goto("/");
  const numero = page.locator(".papel-numero-grande");
  await expect(numero).toHaveText(/^Nº \d{2}$/);
  const texto = await numero.textContent();
  const n = Number(texto!.slice(3));
  expect(n).toBeGreaterThanOrEqual(1);
  expect(n).toBeLessThanOrEqual(10);
  await page.getByLabel("Nombre del abonado").fill("Inés");
  await page.keyboard.press("Enter");
  await expect(page.locator(".tarjeta-papel--mini .papel-numero")).toHaveText(texto!);
  await page.reload();
  await expect(page.locator(".papel-numero-grande")).toHaveText(texto!);
});
test("la ficha de abonados se abre sobre la lámpara, se cierra al salir y con el foco del teclado", async ({ page }) => {
  await entrar(page);
  const ficha = page.locator(".ficha-abonados");
  await expect(ficha).toHaveCount(0);
  const lampara = await aPagina(page, { x: CLAVIJA_L01.x, y: CLAVIJA_L01.y - 62 });
  await page.mouse.move(lampara.x, lampara.y);
  await expect(ficha).toHaveText(/Línea libre/);
  await page.mouse.move(lampara.x + 200, lampara.y + 200);
  await expect(ficha).toHaveCount(0);
  // El doble de voz no publica presencia: la línea sigue «libre» aunque se pase varias veces.
  await page.mouse.move(lampara.x, lampara.y);
  await expect(ficha).toHaveCount(1);
  await page.mouse.move(lampara.x + 200, lampara.y + 200);
  await expect(ficha).toHaveCount(0);
  // Con el teclado: el foco en la toma abre la ficha de su lámpara.
  await page.keyboard.press("Tab");
  await expect(ficha).toHaveCount(1);
  await expect(page.locator(".clavija").first()).toHaveAttribute("aria-describedby", "ficha-L01");
});

test("arrastrar el cable a una clavija la enchufa y soltarlo lejos lo desenchufa", async ({ page }) => {
  await entrar(page);
  await expect(page.getByText("Tu cable · arrástralo a una clavija")).toBeVisible();
  await arrastrar(page, AGARRE_REPOSO, { x: CLAVIJA_L01.x + 15, y: CLAVIJA_L01.y - 10 });
  await expect(page.locator('[data-linea="L01"] [data-variante="enchufada"]')).toHaveCount(1);
  await expect(page.locator("[aria-live=polite]")).toHaveText("Conectado a Tertulia del café");

  // Cambiar de línea
  await arrastrar(page, CLAVIJA_L01, CLAVIJA_L05);
  await expect(page.locator('[data-linea="L05"] [data-variante="enchufada"]')).toHaveCount(1);
  await expect(page.locator('[data-variante="enchufada"]')).toHaveCount(1);

  // Soltar lejos de todas: vuelve a la repisa
  await arrastrar(page, CLAVIJA_L05, { x: 470, y: 420 });
  await expect(page.locator('[data-variante="enchufada"]')).toHaveCount(0);
  await expect(page.locator("[aria-live=polite]")).toHaveText("Cable en la repisa");
});

/** Posición (en el lienzo) de la imagen de tu clavija macho vista de lado. */
async function posicionMacho(page: Page) {
  return page.locator('[data-vista="lateral"] image').evaluate((el) => ({
    x: Number(el.getAttribute("x")),
    y: Number(el.getAttribute("y")),
  }));
}

test("soltado lejos, la clavija vuelve con muelle y se puede coger al vuelo", async ({ page }) => {
  await entrar(page);
  const reposo = await posicionMacho(page);
  // Soltar en vacío: no salta a la repisa, la recorre durante ~0,5 s y acaba en su sitio.
  await arrastrar(page, AGARRE_REPOSO, { x: 470, y: 300 });
  await page.waitForTimeout(80);
  const enVuelo = await posicionMacho(page);
  expect(Math.hypot(enVuelo.x - reposo.x, enVuelo.y - reposo.y)).toBeGreaterThan(20);
  await page.waitForTimeout(800);
  expect(await posicionMacho(page)).toEqual(reposo);
  await expect(page.getByText("Tu cable · arrástralo a una clavija")).toBeVisible();

  // Cogerla mientras vuelve: el arrastre sigue desde donde estaba, sin saltos. Se lee la posición
  // y se pulsa en el mismo fotograma (desde la página): con el ratón de Playwright la clavija ya se
  // habría movido entre leer y pulsar.
  await arrastrar(page, AGARRE_REPOSO, { x: 470, y: 300 });
  await page.waitForTimeout(120);
  const r = await page.evaluate(async () => {
    const siguiente = () => new Promise((ok) => requestAnimationFrame(() => ok(null)));
    const img = () => document.querySelector('[data-vista="lateral"] image')!;
    const pos = () => ({ x: Number(img().getAttribute("x")), y: Number(img().getAttribute("y")) });
    const agarre = document.querySelector("[data-extremo]")!;
    const caja = agarre.getBoundingClientRect();
    const xy = { clientX: caja.x + caja.width / 2, clientY: caja.y + caja.height / 2 };
    const antes = pos();
    const opciones = { bubbles: true, pointerId: 1, pointerType: "mouse", isPrimary: true, buttons: 1, ...xy };
    agarre.dispatchEvent(new PointerEvent("pointerdown", opciones));
    await siguiente();
    await siguiente();
    const alCoger = pos();
    for (let i = 0; i < 15; i++) await siguiente();
    return { antes, alCoger, quieta: pos() };
  });
  expect(Math.hypot(r.alCoger.x - r.antes.x, r.alCoger.y - r.antes.y)).toBeLessThan(1);
  expect(Math.hypot(r.quieta.x - r.alCoger.x, r.quieta.y - r.alCoger.y)).toBeLessThan(1);
  await page.locator("svg.tablero").dispatchEvent("pointerup", { pointerId: 1 });
  await expect(page.locator('[data-vista="lateral"]')).toHaveCount(1);
  // Al soltarla vuelve a la repisa y se puede enchufar con normalidad.
  await page.waitForTimeout(800);
  expect(await posicionMacho(page)).toEqual(reposo);
  await arrastrar(page, AGARRE_REPOSO, CLAVIJA_L01);
  await expect(page.locator('[data-linea="L01"] [data-variante="enchufada"]')).toHaveCount(1);
});

test("con teclado: Tab recorre, Enter enchufa, Escape desenchufa y el foco es de latón", async ({ page }) => {
  await entrar(page);
  const clavijas = page.locator(".clavija");
  await expect(clavijas).toHaveCount(6);
  await page.keyboard.press("Tab");
  await expect(clavijas.nth(0)).toBeFocused();
  await expect(clavijas.nth(0)).toHaveAttribute("aria-label", "Tertulia del café, 0 abonados");
  // El anillo de latón va dentro de clavija/foco.webp.
  await expect(page.locator('[data-linea="L01"] [data-variante="foco"] image')).toHaveAttribute("href", "/figma/clavija/foco.webp");
  await page.keyboard.press("Tab");
  await expect(clavijas.nth(1)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator('[data-linea="L02"] [data-variante="enchufada"]')).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(page.locator('[data-variante="enchufada"]')).toHaveCount(0);

  for (let i = 0; i < 5; i++) await page.keyboard.press("Tab");
  const ambiente = page.getByRole("switch", { name: "Sonido ambiente" });
  await expect(ambiente).toBeFocused();
  await expect(ambiente).toHaveAttribute("aria-checked", "true");
  await page.keyboard.press("Space");
  await expect(ambiente).toHaveAttribute("aria-checked", "false");
});

for (const [ancho, alto] of [
  [1280, 720],
  [1280, 800],
  [1920, 1080],
] as const) {
  test(`la Escena cabe entera a ${ancho}×${alto} sin barras de desplazamiento`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: alto });
    await entrar(page);
    const medidas = await page.evaluate(() => {
      const svg = document.querySelector("svg.tablero")!;
      const ctm = (svg as SVGSVGElement).getScreenCTM()!;
      return {
        scrollW: document.documentElement.scrollWidth,
        scrollH: document.documentElement.scrollHeight,
        escala: ctm.a,
        x0: ctm.e,
        y0: ctm.f,
        unicoSvg: document.querySelectorAll("main svg").length,
      };
    });
    expect(medidas.scrollW).toBeLessThanOrEqual(ancho);
    expect(medidas.scrollH).toBeLessThanOrEqual(alto);
    expect(medidas.unicoSvg).toBe(1);
    const escalaEsperada = Math.min(ancho / 1280, alto / 800);
    expect(medidas.escala).toBeCloseTo(escalaEsperada, 3);
    expect(medidas.x0).toBeGreaterThanOrEqual(-0.5);
    expect(medidas.y0).toBeGreaterThanOrEqual(-0.5);
    expect(medidas.x0 + 1280 * medidas.escala).toBeLessThanOrEqual(ancho + 0.5);
    expect(medidas.y0 + 800 * medidas.escala).toBeLessThanOrEqual(alto + 0.5);
    await page.screenshot({ path: `test-results/escena-${ancho}x${alto}.png` });
  });
}

test("accesibilidad: decorados ocultos, estado sin depender solo del color y foco visible en la tarjeta", async ({ page }) => {
  await page.goto("/");
  const campo = page.getByLabel("Nombre del abonado");
  await expect(campo).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  const foco = await campo.evaluate((el) => getComputedStyle(el).outlineStyle + " " + getComputedStyle(el).outlineWidth);
  expect(foco).toBe("solid 2px");
  await campo.fill("Inés");
  await page.keyboard.press("Enter");
  const arbol = await page.locator("svg.tablero").evaluate((svg) => {
    const oculto = (el: Element) => !!el.closest('[aria-hidden="true"]');
    return {
      tornillosVisibles: [...svg.querySelectorAll("line")].filter((l) => !oculto(l)).length,
      placasLeidas: [...svg.querySelectorAll("text")].filter((t) => !oculto(t) && t.textContent === "Tertulia del café").length,
      clavijasOcultas: [...svg.querySelectorAll(".clavija")].filter(oculto).length,
      cableOculto: !!svg.querySelector('[data-capa="cable"]') === false || oculto(svg.querySelector('[data-capa="cable"]')!),
    };
  });
  expect(arbol).toEqual({ tornillosVisibles: 0, placasLeidas: 0, clavijasOcultas: 0, cableOculto: true });
  // Pilotos libres = contorno sin relleno; ocupados = relleno. Lámparas: data-estado.
  await expect(page.locator('[data-estado="apagada"]')).toHaveCount(6);
  await expect(page.locator('[data-encendidos="0"]')).toHaveCount(6);
});
