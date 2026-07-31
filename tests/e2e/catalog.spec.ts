import { expect, test } from "@playwright/test";
import { expectNoHorizontalOverflow, expectNoSeriousAccessibilityViolations } from "./helpers";

test.describe("catálogo paginado", () => {
  test("entrega una página acotada y permite buscar por nombre", async ({ page }) => {
    await page.goto("/productos");

    const productLinks = page.getByRole("link", { name: /^ver /i });
    const visibleCount = await productLinks.count();
    expect(visibleCount).toBeGreaterThan(0);
    expect(visibleCount).toBeLessThanOrEqual(24);

    await page.getByLabel(/buscar en el catálogo/i).fill("Guantes Street Pro");
    await page
      .locator("form.catalog-search")
      .getByRole("button", { name: /^buscar(?:\s+ir)?$/i })
      .click();

    await expect(page).toHaveURL(/q=Guantes(?:\+|%20)Street(?:\+|%20)Pro/i);
    await expect(page.getByRole("heading", { name: "Guantes Street Pro" })).toBeVisible();
    await expect(page.getByRole("link", { name: /ver guantes street pro/i })).toHaveAttribute(
      "href",
      /\/productos\/guantes-street-pro-3$/,
    );
  });

  test("refleja el filtro de categoría en una URL compartible", async ({ page }) => {
    await page.goto("/productos");
    await page
      .getByRole("navigation", { name: /categorías/i })
      .getByRole("link", { name: /^guantes$/i })
      .click();

    await expect(page).toHaveURL(/categoria=guantes/);
    await expect(
      page.getByRole("navigation", { name: /categorías/i }).getByRole("link", {
        name: /^guantes$/i,
      }),
    ).toHaveClass(/active/);
    const filteredCards = page.locator("article.product-card");
    expect(await filteredCards.count()).toBeGreaterThan(0);
    const categoryLabels = await filteredCards
      .locator(".product-card-meta span:first-child")
      .allTextContents();
    expect(categoryLabels.every((label) => label.trim() === "Guantes")).toBe(true);
  });

  test("muestra un estado vacío recuperable", async ({ page }) => {
    await page.goto("/productos?q=producto-que-no-existe-xyz");
    await expect(page.getByRole("heading", { name: /sin resultados/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /limpiar búsqueda/i })).toBeVisible();
  });

  test("normaliza parámetros repetidos sin responder con error", async ({ page }) => {
    const response = await page.goto("/productos?q=Guantes%20Street%20Pro&q=otro");

    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { name: "Guantes Street Pro" })).toBeVisible();
  });

  test("es accesible y no desborda en móvil", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/productos");
    await expectNoHorizontalOverflow(page);
    await expectNoSeriousAccessibilityViolations(page);
  });
});
