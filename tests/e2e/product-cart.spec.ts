import { expect, test } from "@playwright/test";
import { expectNoSeriousAccessibilityViolations, waitForReactHydration } from "./helpers";

test.describe("ficha de producto", () => {
  test("renderiza metadatos y devuelve 404 real para un slug inexistente", async ({ page }) => {
    await page.goto("/productos/casco-apex-gt-1");

    await expect(page.getByRole("heading", { level: 1, name: "Casco Apex GT" })).toBeVisible();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      /\/productos\/casco-apex-gt-1$/,
    );
    await expect(page.getByRole("region", { name: /imágenes de casco apex gt/i })).toBeVisible();
    await expect(page.getByRole("group", { name: /elegí una opción/i })).toHaveCount(0);

    const missingResponse = await page.goto("/productos/producto-inexistente-e2e");
    expect(missingResponse?.status()).toBe(404);
  });

  test("exige variante y cambia regular, dúo y mayorista según cantidad", async ({ page }) => {
    await page.goto("/productos/guantes-street-pro-3");

    const addButton = page.getByRole("button", {
      name: /agregar al carrito/i,
    });
    await waitForReactHydration(addButton);
    await expect(addButton).toBeDisabled();
    const variantGroup = page.getByRole("group", { name: /elegí una opción/i });
    const mediumVariant = variantGroup.getByRole("radio", { name: "M", exact: true });
    await mediumVariant.locator("xpath=..").click();
    await expect(mediumVariant).toBeChecked();
    await expect(addButton).toBeEnabled();
    await expect(page.getByText("Precio regular", { exact: true })).toBeVisible();

    const increase = page.getByRole("button", {
      name: /aumentar cantidad/i,
    });
    await increase.click();
    await expect(page.getByText("Precio dúo", { exact: true })).toBeVisible();

    for (let quantity = 2; quantity < 10; quantity += 1) {
      await increase.click();
    }
    await expect(page.getByText("Precio mayorista", { exact: true })).toBeVisible();
    await expect(page.locator(".quantity-control").getByText("10", { exact: true })).toBeVisible();
  });

  test("agrega una variante válida y abre el carrito recalculado", async ({ page }) => {
    await page.goto("/productos/guantes-street-pro-3");
    await waitForReactHydration(page.getByRole("button", { name: /agregar al carrito/i }));
    const variantGroup = page.getByRole("group", { name: /elegí una opción/i });
    const largeVariant = variantGroup.getByRole("radio", { name: "L", exact: true });
    await largeVariant.locator("xpath=..").click();
    await expect(largeVariant).toBeChecked();

    const cartResponse = page.waitForResponse(
      (response) =>
        response.url().endsWith("/api/catalog/cart") && response.request().method() === "POST",
    );
    await page.getByRole("button", { name: /agregar al carrito/i }).click();
    expect((await cartResponse).status()).toBe(200);

    const dialog = page.getByRole("dialog", { name: /tu carrito/i });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("heading", { name: "Guantes Street Pro" })).toBeVisible();
    await expect(dialog.getByText(/opción: l/i)).toBeVisible();
    await expect(dialog.getByRole("link", { name: /finalizar por whatsapp/i })).toHaveAttribute(
      "href",
      /^https:\/\/wa\.me\//,
    );
  });

  test("muestra el nivel usando también la cantidad válida ya guardada", async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem(
        "motomania-cart-v3",
        JSON.stringify({
          version: 3,
          lines: [{ productId: 3, variant: "M", quantity: 1 }],
        }),
      );
    });
    await page.goto("/productos/guantes-street-pro-3");

    await expect(page.getByText("Precio dúo", { exact: true })).toBeVisible();
    await expect(page.getByText(/precio según 2 en total/i)).toBeVisible();
  });

  test("no presenta violaciones serias de accesibilidad", async ({ page }) => {
    await page.goto("/productos/casco-apex-gt-1");
    await expectNoSeriousAccessibilityViolations(page);
  });
});

test.describe("carrito local", () => {
  test("persiste solo identificadores y recalcula el precio en servidor", async ({ page }) => {
    await page.goto("/productos");

    const card = page.locator("article.product-card").filter({ hasText: "Guantes Aero Mesh" });
    await waitForReactHydration(card.getByRole("button", { name: /^agregar/i }));
    await card.getByRole("button", { name: /^agregar/i }).click();

    await expect(page.getByLabel(/1 productos en el carrito/i)).toBeVisible();
    const stored = await page.evaluate(() =>
      JSON.parse(window.localStorage.getItem("motomania-cart-v3") || "{}"),
    );
    expect(stored).toEqual({
      version: 3,
      lines: [{ productId: 6, quantity: 1 }],
    });
    expect(JSON.stringify(stored)).not.toMatch(/price|subtotal|totalCents/i);

    const trigger = page.locator("button.cart-trigger");
    await expect(trigger).toHaveAccessibleName(/carrito/i);
    const cartResponse = page.waitForResponse(
      (response) =>
        response.url().endsWith("/api/catalog/cart") && response.request().method() === "POST",
    );
    await trigger.click();
    expect((await cartResponse).status()).toBe(200);

    const dialog = page.getByRole("dialog", { name: /tu carrito/i });
    await expect(dialog.getByRole("heading", { name: "Guantes Aero Mesh" })).toBeVisible();
    await expect(dialog.getByText(/695/).first()).toBeVisible();

    const repriceResponse = page.waitForResponse(
      (response) =>
        response.url().endsWith("/api/catalog/cart") && response.request().method() === "POST",
    );
    await dialog.getByRole("button", { name: /aumentar guantes aero mesh/i }).click();
    expect((await repriceResponse).status()).toBe(200);
    await expect(dialog.getByText(/645/).first()).toBeVisible();

    const checkout = dialog.getByRole("link", {
      name: /finalizar por whatsapp/i,
    });
    const checkoutUrl = new URL((await checkout.getAttribute("href")) ?? "");
    expect(checkoutUrl.hostname).toBe("wa.me");
    expect(checkoutUrl.searchParams.get("text")).toContain("2 × Guantes Aero Mesh");

    await page.reload();
    await expect(page.getByLabel(/2 productos en el carrito/i)).toBeVisible();
  });

  test("cierra con Escape y devuelve el foco al disparador", async ({ page }) => {
    await page.goto("/");
    const trigger = page.locator("button.cart-trigger");
    await expect(trigger).toHaveAccessibleName(/carrito/i);
    await trigger.focus();
    await trigger.press("Enter");

    const dialog = page.getByRole("dialog", { name: /tu carrito/i });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("button", { name: /cerrar carrito/i })).toBeFocused();
    await expect(page.locator("main")).toHaveAttribute("inert", "");

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(page.locator("main")).not.toHaveAttribute("inert", "");
  });

  test("ocupa la pantalla disponible en móvil", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "chromium");
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/");
    const trigger = page.locator("button.cart-trigger");
    await expect(trigger).toHaveAccessibleName(/carrito/i);
    await waitForReactHydration(trigger);
    await trigger.click();

    const bounds = await page.getByRole("dialog", { name: /tu carrito/i }).boundingBox();
    expect(bounds?.width).toBeGreaterThanOrEqual(359);
    expect(bounds?.height).toBeGreaterThanOrEqual(799);
  });
});
