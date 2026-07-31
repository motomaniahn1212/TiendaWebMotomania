import { describe, expect, it } from "vitest";
import { MemoryCatalogRepository } from "@/server/repositories/catalog-repository";
import { makeCatalogProduct } from "./catalog-fixture";

describe("MemoryCatalogRepository.listCategories", () => {
  it("deduplica, excluye categorías sin productos activos y ordena por nombre", async () => {
    const repository = new MemoryCatalogRepository([
      makeCatalogProduct({
        id: 1,
        sku: "CASCO-1",
        slug: "casco-activo-1",
        category: { slug: "cascos", name: "Cascos" },
      }),
      makeCatalogProduct({
        id: 2,
        sku: "CASCO-2",
        slug: "casco-activo-2",
        category: { slug: "cascos", name: "Cascos" },
      }),
      makeCatalogProduct({
        id: 3,
        sku: "ACCESORIO-3",
        slug: "accesorio-activo-3",
        category: { slug: "accesorios", name: "Accesorios" },
      }),
      makeCatalogProduct({
        id: 4,
        sku: "ROPA-4",
        slug: "ropa-inactiva-4",
        status: "INACTIVE",
        category: { slug: "ropa", name: "Ropa" },
      }),
    ]);

    await expect(repository.listCategories()).resolves.toEqual([
      { slug: "accesorios", name: "Accesorios" },
      { slug: "cascos", name: "Cascos" },
    ]);
  });
});
