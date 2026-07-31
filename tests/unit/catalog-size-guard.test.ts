import { describe, expect, it } from "vitest";
import {
  assertFullCatalogSizeIsSafe,
  fullCatalogSizeGuardFromEnvironment,
} from "@/server/sync/catalog-size-guard";

const guard = {
  minimumProducts: 4_000,
  maximumDropPercent: 20,
};

describe("full catalog size guard", () => {
  it("rechaza snapshots por debajo del mínimo absoluto", () => {
    expect(() =>
      assertFullCatalogSizeIsSafe({
        incomingCount: 100,
        currentCount: 5_000,
        guard,
        allowLargeCatalogDrop: false,
      }),
    ).toThrow(/mínimo configurado/i);
  });

  it("rechaza una caída superior al porcentaje permitido", () => {
    expect(() =>
      assertFullCatalogSizeIsSafe({
        incomingCount: 4_000,
        currentCount: 5_100,
        guard,
        allowLargeCatalogDrop: false,
      }),
    ).toThrow(/reduciría el catálogo/i);
  });

  it("acepta una reducción pequeña y un override manual explícito", () => {
    expect(() =>
      assertFullCatalogSizeIsSafe({
        incomingCount: 4_500,
        currentCount: 5_000,
        guard,
        allowLargeCatalogDrop: false,
      }),
    ).not.toThrow();
    expect(() =>
      assertFullCatalogSizeIsSafe({
        incomingCount: 100,
        currentCount: 5_000,
        guard,
        allowLargeCatalogDrop: true,
      }),
    ).not.toThrow();
  });

  it("usa valores locales conservadores sin exigir un catálogo real", () => {
    expect(fullCatalogSizeGuardFromEnvironment({ NODE_ENV: "test" })).toEqual({
      minimumProducts: 1,
      maximumDropPercent: 20,
    });
  });

  it("falla de forma cerrada con límites mal configurados", () => {
    expect(() =>
      fullCatalogSizeGuardFromEnvironment({
        NODE_ENV: "production",
        CATALOG_FULL_SYNC_MIN_PRODUCTS: "0",
        CATALOG_FULL_SYNC_MAX_DROP_PERCENT: "100",
      }),
    ).toThrow(/entre 1 y 100000/i);
  });
});
