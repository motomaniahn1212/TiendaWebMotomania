import { describe, expect, it } from "vitest";
import { makeCatalogProduct } from "./catalog-fixture";
import {
  catalogBatchBodyByteLength,
  createCatalogBatches,
  createCatalogSyncRequestId,
  MAX_SYNC_BATCH_BODY_BYTES,
} from "../../tools/catalog-sync/sync-api-client";

describe("catalog sync client batching", () => {
  it("genera un requestId estable para reanudar el mismo snapshot", () => {
    const input = {
      mode: "FULL" as const,
      checksum: "a".repeat(64),
      sourceGeneratedAt: "2026-07-30T12:00:00.000Z",
    };
    const first = createCatalogSyncRequestId(input);

    expect(first).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(createCatalogSyncRequestId(input)).toBe(first);
    expect(
      createCatalogSyncRequestId({
        ...input,
        sourceGeneratedAt: "2026-07-30T12:15:00.000Z",
      }),
    ).not.toBe(first);
    expect(
      createCatalogSyncRequestId({
        ...input,
        allowLargeCatalogDrop: true,
        largeCatalogDropReason: "Depuración masiva aprobada.",
      }),
    ).not.toBe(first);
  });

  it("limita cada lote por cantidad de productos", () => {
    const products = Array.from({ length: 251 }, (_, index) =>
      makeCatalogProduct({
        id: index + 1,
        sku: `SKU-${index + 1}`,
        slug: `producto-${index + 1}`,
      }),
    );

    expect(createCatalogBatches(products).map((batch) => batch.length)).toEqual([250, 1]);
  });

  it("también divide por bytes para no superar el límite HTTP", () => {
    const longPart = "x".repeat(1_700);
    const baseImage = makeCatalogProduct().images[0]!;
    const products = Array.from({ length: 90 }, (_, index) =>
      makeCatalogProduct({
        id: index + 1,
        sku: `LARGE-${index + 1}`,
        slug: `grande-${index + 1}`,
        description: "d".repeat(8_000),
        images: Array.from({ length: 48 }, (_, imageIndex) => ({
          ...baseImage,
          url: `https://cdn.example/${index}/${imageIndex}/${longPart}.webp`,
          width: 480 + imageIndex,
          contentHash: (index * 100 + imageIndex).toString(16).padStart(64, "0"),
        })),
      }),
    );
    const batches = createCatalogBatches(products);

    expect(batches.length).toBeGreaterThan(1);
    for (const [batchNumber, batch] of batches.entries()) {
      expect(catalogBatchBodyByteLength(batch, batchNumber)).toBeLessThanOrEqual(
        MAX_SYNC_BATCH_BODY_BYTES,
      );
    }
  });
});
