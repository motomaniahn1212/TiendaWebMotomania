import { expect, test } from "@playwright/test";
import { interceptWindowOpen, lastInterceptedUrl, waitForReactHydration } from "./helpers";

test.describe("formularios y salida a WhatsApp", () => {
  test.beforeEach(async ({ page }) => {
    await interceptWindowOpen(page);
  });

  test("presenta el respaldo de la tienda sin formulario de preguntas", async ({ page }) => {
    await page.goto("/#respaldo");

    await expect(page.getByRole("heading", { name: /rodá tranquilo/i })).toBeVisible();
    await expect(page.getByLabel(/beneficios de comprar en motomanía/i)).toBeVisible();
    await expect(page.locator("form.finder-form")).toHaveCount(0);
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
});
