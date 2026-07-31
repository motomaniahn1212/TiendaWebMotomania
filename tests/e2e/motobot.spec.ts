import { expect, test } from "@playwright/test";
import { expectNoSeriousAccessibilityViolations, waitForReactHydration } from "./helpers";

test.describe("MotoBot con recuperación limitada", () => {
  test("busca productos relevantes antes de responder", async ({ page }) => {
    await page.goto("/");
    const trigger = page.getByRole("button", { name: /motobot/i });
    await waitForReactHydration(trigger);
    await trigger.click();

    const dialog = page.getByRole("dialog", { name: /motobot/i });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("link", { name: /hablar con un asesor/i })).toHaveCount(0);

    await dialog.getByLabel(/escribí tu consulta para motobot/i).fill("Busco un casco");
    const responsePromise = page.waitForResponse(
      (response) => response.url().endsWith("/api/chat") && response.request().method() === "POST",
    );
    await dialog.getByRole("button", { name: /enviar mensaje/i }).click();
    const response = await responsePromise;

    expect(response.status()).toBe(200);
    const payload = (await response.json()) as {
      reply: string;
      handoff: boolean;
      handoffType: string;
      handoffReason: string;
      suggestions: unknown[];
    };
    expect(payload.reply.length).toBeGreaterThan(0);
    expect(typeof payload.handoff).toBe("boolean");
    expect(payload.handoff ? payload.handoffType : "none").not.toBe("");
    expect(typeof payload.handoffReason).toBe("string");
    expect(payload.suggestions.length).toBeLessThanOrEqual(10);
    const request = response.request().postDataJSON() as {
      messages: unknown[];
      cart: unknown[];
      page: { path: string };
    };
    expect(request.messages.length).toBeLessThanOrEqual(8);
    expect(request.cart.length).toBeLessThanOrEqual(50);
    expect(request.page.path).toBe("/");
    const suggestion = dialog.getByRole("link", { name: /casco apex gt/i });
    await expect(suggestion).toBeVisible();
    await expectNoSeriousAccessibilityViolations(page);
    await suggestion.click();
    await expect(page).toHaveURL(/\/productos\/casco-apex-gt-1$/);
    await expect(dialog).toBeHidden();
    await expect(page.locator("main")).not.toHaveAttribute("inert", "");
    await expect(page.getByRole("heading", { level: 1, name: /casco apex gt/i })).toBeVisible();
  });

  test("muestra handoff únicamente cuando la respuesta lo recomienda", async ({ page }) => {
    await page.goto("/");
    const trigger = page.getByRole("button", { name: /motobot/i });
    await waitForReactHydration(trigger);
    await trigger.click();
    const dialog = page.getByRole("dialog", { name: /motobot/i });

    await dialog
      .getByLabel(/escribí tu consulta para motobot/i)
      .fill("Necesito una persona para un producto xyz-no-existe");
    const responsePromise = page.waitForResponse(
      (response) => response.url().endsWith("/api/chat") && response.request().method() === "POST",
    );
    await dialog.getByRole("button", { name: /enviar mensaje/i }).click();
    const payload = (await (await responsePromise).json()) as {
      handoff: boolean;
      handoffType: string;
      handoffReason: string;
    };
    expect(payload.handoff).toBe(true);
    expect(payload.handoffType).not.toBe("none");
    expect(payload.handoffReason.length).toBeGreaterThan(0);

    await expect(dialog.getByRole("link", { name: /hablar con un asesor/i })).toBeVisible();
  });

  test("contiene el foco, cierra con Escape y lo devuelve al disparador", async ({ page }) => {
    await page.goto("/");
    const trigger = page.getByRole("button", { name: /motobot/i });
    await waitForReactHydration(trigger);
    await trigger.focus();
    await trigger.press("Enter");

    const dialog = page.getByRole("dialog", { name: /motobot/i });
    const input = dialog.getByLabel(/escribí tu consulta para motobot/i);
    await expect(input).toBeFocused();

    await page.keyboard.press("Shift+Tab");
    await expect(dialog.getByRole("button", { name: /cerrar motobot/i })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(input).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });
});
