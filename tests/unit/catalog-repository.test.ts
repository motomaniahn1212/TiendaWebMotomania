import { describe, expect, it } from "vitest";

import { MemoryCatalogRepository } from "../../src/server/repositories/catalog-repository";
import { makeCatalogProduct } from "./catalog-fixture";

describe("MemoryCatalogRepository", () => {
  const repository = new MemoryCatalogRepository([
    makeCatalogProduct(),
    makeCatalogProduct({
      id: 102,
      sku: "GUANTE-102",
      slug: "guante-prueba-102",
      name: "Guante urbano",
      category: { slug: "guantes", name: "Guantes" },
      variants: [],
      featured: true,
    }),
    makeCatalogProduct({
      id: 103,
      sku: "OCULTO-103",
      slug: "producto-inactivo-103",
      name: "Producto inactivo",
      status: "INACTIVE",
    }),
  ]);

  it("no entrega productos inactivos", async () => {
    const result = await repository.list();
    expect(result.total).toBe(2);
    expect(result.items.map((product) => product.id)).not.toContain(103);
  });

  it("permite consultas internas pequeñas sin cambiar el límite público", async () => {
    const result = await repository.list({ pageSize: 1 });

    expect(result.items).toHaveLength(1);
    expect(result.pageSize).toBe(1);
  });

  it("busca por nombre y categoría", async () => {
    const result = await repository.list({ search: "guante" });
    expect(result.items.map((product) => product.id)).toEqual([102]);
  });

  it("limita el contexto del asistente a diez productos", async () => {
    const result = await repository.searchForAssistant("prueba", 50);
    expect(result.length).toBeLessThanOrEqual(10);
  });

  it("resuelve varios IDs en una sola operación y omite inactivos", async () => {
    const products = await repository.findByIds([103, 102, 102, -1]);
    expect(products.map((product) => product.id)).toEqual([102]);
  });

  it("genera entradas ligeras para sitemap sin productos inactivos", async () => {
    await expect(repository.listSitemapEntries()).resolves.toEqual([
      {
        slug: "casco-prueba-101",
        sourceUpdatedAt: "2026-07-30T12:00:00.000Z",
      },
      {
        slug: "guante-prueba-102",
        sourceUpdatedAt: "2026-07-30T12:00:00.000Z",
      },
    ]);
  });
});
