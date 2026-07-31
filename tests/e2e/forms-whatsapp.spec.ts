import { expect, test } from "@playwright/test";
import { interceptWindowOpen, lastInterceptedUrl, waitForReactHydration } from "./helpers";

test.describe("formularios y salida a WhatsApp", () => {
  test.beforeEach(async ({ page }) => {
    await interceptWindowOpen(page);
  });

  test("prepara una consulta de compatibilidad sin enviarla", async ({ page }) => {
    await page.goto("/#compatibilidad");
    await waitForReactHydration(page.locator("form.finder-form"));

    await page.getByLabel(/^marca$/i).selectOption({ label: "Honda" });
    await page.getByLabel(/^modelo$/i).fill("CB190R");
    await page.getByLabel(/^año$/i).fill("2025");
    await page.locator("#bike-need").selectOption({ label: "Accesorios" });
    await page.getByRole("button", { name: /consultar compatibilidad/i }).click();

    await expect(page.getByText(/abrimos whatsapp con tu consulta lista/i)).toBeVisible();

    const rawUrl = await lastInterceptedUrl(page);
    expect(rawUrl).toBeTruthy();
    const url = new URL(rawUrl ?? "https://invalid.test");
    expect(url.hostname).toBe("wa.me");
    expect(url.searchParams.get("text")).toContain("Marca: Honda");
    expect(url.searchParams.get("text")).toContain("Modelo: CB190R");
    expect(url.searchParams.get("text")).toContain("Año: 2025");
  });

  test("prepara una solicitud mayorista sin persistir ni enviar el lead", async ({ page }) => {
    await page.goto("/#mayoreo");
    await waitForReactHydration(page.locator("form.wholesale-form"));

    await page.getByLabel(/nombre completo/i).fill("Persona de Prueba");
    await page.getByLabel(/negocio o tienda/i).fill("Tienda de Prueba");
    await page.getByLabel(/^ciudad$/i).fill("Tegucigalpa");
    await page.getByLabel(/teléfono \/ whatsapp/i).fill("99999999");
    await page.getByLabel(/productos de interés/i).selectOption({ label: "Cascos" });
    await page.getByLabel(/cantidad aproximada/i).selectOption({ label: "10 a 20 unidades" });
    await page.getByLabel(/asesor preferido/i).selectOption({ index: 1 });
    await page.getByLabel(/qué necesitás\? opcional/i).fill("Cascos surtidos para cotizar");
    await page.getByRole("button", { name: /enviar solicitud por whatsapp/i }).click();

    await expect(page.getByText(/abrimos whatsapp con tus datos listos/i)).toBeVisible();

    const rawUrl = await lastInterceptedUrl(page);
    expect(rawUrl).toBeTruthy();
    const url = new URL(rawUrl ?? "https://invalid.test");
    expect(url.hostname).toBe("wa.me");
    expect(url.searchParams.get("text")).toContain("Nombre: Persona de Prueba");
    expect(url.searchParams.get("text")).toContain("Cantidad aproximada: 10 a 20 unidades");
  });

  test("mantiene la validación nativa antes de abrir WhatsApp", async ({ page }) => {
    await page.goto("/#compatibilidad");
    await waitForReactHydration(page.locator("form.finder-form"));
    await page.getByRole("button", { name: /consultar compatibilidad/i }).click();

    expect(await lastInterceptedUrl(page)).toBeNull();
    await expect(page.getByLabel(/^marca$/i)).toBeFocused();
  });
});
