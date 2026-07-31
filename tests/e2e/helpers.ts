import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page } from "@playwright/test";

export async function expectNoSeriousAccessibilityViolations(page: Page) {
  const report = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  const blocking = report.violations;
  const summary = blocking.map((violation) => ({
    rule: violation.id,
    help: violation.help,
    nodes: violation.nodes.map((node) => ({
      target: node.target.join(" "),
      failure: node.failureSummary,
    })),
  }));

  expect(
    summary,
    blocking
      .map(
        (violation) =>
          `${violation.id}: ${violation.help}\n${violation.nodes
            .map((node) => `  ${node.target.join(" ")}: ${node.failureSummary}`)
            .join("\n")}`,
      )
      .join("\n\n"),
  ).toEqual([]);
}

export async function interceptWindowOpen(page: Page) {
  await page.addInitScript(() => {
    window.open = ((url?: string | URL) => {
      window.sessionStorage.setItem("__motomania_e2e_opened_url", String(url ?? ""));
      return null;
    }) as typeof window.open;
  });
}

export async function lastInterceptedUrl(page: Page) {
  return page.evaluate(() => window.sessionStorage.getItem("__motomania_e2e_opened_url"));
}

export async function expectNoHorizontalOverflow(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
      ),
    )
    .toBe(true);
}

export async function waitForReactHydration(locator: Locator) {
  await expect
    .poll(
      () =>
        locator.evaluate((element) =>
          Object.getOwnPropertyNames(element).some(
            (key) =>
              key.startsWith("__reactProps$") ||
              key.startsWith("__reactFiber$") ||
              key.startsWith("__reactInternalInstance$"),
          ),
        ),
      {
        message: "El control interactivo debe estar hidratado antes de usarlo.",
        timeout: 15_000,
      },
    )
    .toBe(true);
}
