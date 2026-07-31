import { expect, test } from "@playwright/test";
import {
  expectNoHorizontalOverflow,
  expectNoSeriousAccessibilityViolations,
  waitForReactHydration,
} from "./helpers";

test.describe("inicio público", () => {
  test("presenta la propuesta y lleva al catálogo", async ({ page }) => {
    await page.goto("/");

    await expect(page).toHaveTitle(/Motomanía/i);
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /qué le hace falta a tu moto/i,
      }),
    ).toBeVisible();
    await expect(page.getByRole("region", { name: /beneficios de motomanía/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /productos destacados/i })).toBeVisible();

    await page.getByRole("link", { name: /explorar catálogo/i }).click();
    await expect(page).toHaveURL(/\/productos$/);
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /encontrá lo que tu moto necesita/i,
      }),
    ).toBeVisible();
  });

  test("cumple la revisión automática de accesibilidad principal", async ({ page }) => {
    await page.goto("/");
    await expectNoSeriousAccessibilityViolations(page);
  });

  test("permite abrir y cerrar el menú móvil con teclado", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "chromium");
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/");

    const menuButton = page.locator('button[aria-controls="mobile-navigation"]');
    await expect(menuButton).toBeVisible();
    await expect(menuButton).toHaveAccessibleName(/abrir menú/i);
    await waitForReactHydration(menuButton);
    await menuButton.press("Enter");
    await expect(menuButton).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByRole("navigation", { name: /navegación móvil/i })).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(page.getByRole("navigation", { name: /navegación móvil/i })).toBeHidden();
    await expect(menuButton).toBeFocused();
  });

  for (const viewport of [
    { width: 360, height: 800 },
    { width: 768, height: 1024 },
    { width: 1440, height: 1000 },
  ]) {
    test(`no genera scroll horizontal a ${viewport.width}px`, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name !== "chromium");
      await page.setViewportSize(viewport);
      await page.goto("/");
      await expectNoHorizontalOverflow(page);
    });
  }
});
