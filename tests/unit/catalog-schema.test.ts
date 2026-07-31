import { describe, expect, it } from "vitest";

import {
  CATALOG_BATCH_SIZE,
  catalogBatchSchema,
  catalogSyncStartSchema,
  findForbiddenFieldPaths,
  publicCatalogProductSchema,
  publicImageUrlSchema,
} from "../../src/features/catalog/domain/catalog-schema";
import { makeCatalogProduct } from "./catalog-fixture";

describe("publicCatalogProductSchema", () => {
  it("acepta el contrato público completo con dinero en centavos", () => {
    const product = makeCatalogProduct();
    expect(product.id).toBe(101);
    expect(product.prices[0]?.unitPriceCents).toBe(300_000);
  });

  it("rechaza claves desconocidas en cualquier producto", () => {
    const product = {
      ...makeCatalogProduct(),
      internalNotes: "No debe publicarse",
    };
    expect(() => publicCatalogProductSchema.parse(product)).toThrow();
  });

  it("detecta nombres de campos sensibles antes de sanear", () => {
    expect(
      findForbiddenFieldPaths({
        id: 1,
        supplier: "privado",
        nested: { replacement_cost: 100 },
      }),
    ).toEqual(["supplier", "nested.replacement_cost"]);
  });

  it("rechaza niveles de precio invertidos", () => {
    const product = makeCatalogProduct();
    product.prices[2] = {
      tier: "WHOLESALE",
      minQuantity: 10,
      unitPriceCents: 310_000,
    };
    expect(() => publicCatalogProductSchema.parse(product)).toThrow(/mayorista <= dúo <= regular/i);
  });

  it("acepta activos locales y HTTPS, pero rechaza rutas inseguras", () => {
    expect(publicImageUrlSchema.parse("/products/demo-motorcycle.webp")).toBe(
      "/products/demo-motorcycle.webp",
    );
    expect(publicImageUrlSchema.parse("https://cdn.example.com/product.webp")).toBe(
      "https://cdn.example.com/product.webp",
    );
    expect(() => publicImageUrlSchema.parse("/products/../private.webp")).toThrow();
    expect(() => publicImageUrlSchema.parse("http://cdn.example.com/product.webp")).toThrow();
  });
});

describe("schemas de sesión", () => {
  it("impide publicar un catálogo completo vacío", () => {
    expect(() =>
      catalogSyncStartSchema.parse({
        schemaVersion: 1,
        requestId: "3d594650-3436-4f83-bce7-59301fbf8842",
        mode: "FULL",
        expectedProductCount: 0,
        expectedChecksum: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
        sourceGeneratedAt: "2026-07-30T12:00:00.000Z",
      }),
    ).toThrow(/no puede publicar un catálogo vacío/i);
  });

  it("exige un motivo cuando se autoriza una reducción masiva", () => {
    const request = {
      schemaVersion: 1,
      requestId: "3d594650-3436-4f83-bce7-59301fbf8842",
      mode: "FULL" as const,
      expectedProductCount: 100,
      expectedChecksum: "a".repeat(64),
      sourceGeneratedAt: "2026-07-30T12:00:00.000Z",
      allowLargeCatalogDrop: true,
    };

    expect(() => catalogSyncStartSchema.parse(request)).toThrow(/motivo auditable/i);
    expect(
      catalogSyncStartSchema.parse({
        ...request,
        largeCatalogDropReason: "Depuración masiva aprobada por inventario.",
      }),
    ).toMatchObject({ allowLargeCatalogDrop: true });
  });

  it("limita cada lote a 250 productos", () => {
    const product = makeCatalogProduct();
    expect(() =>
      catalogBatchSchema.parse({
        batchNumber: 0,
        batchChecksum: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
        products: Array.from({ length: CATALOG_BATCH_SIZE + 1 }, (_, index) => ({
          ...product,
          id: index + 1,
          sku: `SKU-${index + 1}`,
          slug: `producto-${index + 1}`,
        })),
      }),
    ).toThrow();
  });

  it("rechaza IDs repetidos dentro del mismo lote", () => {
    const product = makeCatalogProduct();
    expect(() =>
      catalogBatchSchema.parse({
        batchNumber: 0,
        batchChecksum: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
        products: [product, product],
      }),
    ).toThrow(/mismo ID/i);
  });
});
