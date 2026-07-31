import { describe, expect, it } from "vitest";
import type { PublicCatalogProduct } from "@/features/catalog/domain/catalog-schema";
import { priceForQuantity, productQuantity, tierLabel } from "@/features/catalog/domain/pricing";

const product: PublicCatalogProduct = {
  id: 101,
  sku: "TEST-101",
  slug: "producto-de-prueba-101",
  name: "Producto de prueba",
  description: "Fixture público y sintético.",
  category: { slug: "accesorios", name: "Accesorios" },
  status: "ACTIVE",
  availability: "AVAILABLE",
  featured: false,
  compareAtPriceCents: null,
  badge: null,
  variants: [],
  prices: [
    { tier: "REGULAR", minQuantity: 1, unitPriceCents: 100_00 },
    { tier: "DUO", minQuantity: 2, unitPriceCents: 90_00 },
    { tier: "WHOLESALE", minQuantity: 10, unitPriceCents: 75_00 },
  ],
  images: [
    {
      url: "https://example.invalid/producto.webp",
      altText: "Producto de prueba",
      width: 800,
      height: 800,
      format: "webp",
      position: 0,
      contentHash: "a".repeat(64),
    },
  ],
  sourceUpdatedAt: "2026-07-30T00:00:00.000Z",
};

describe("priceForQuantity", () => {
  it.each([
    { quantity: 1, tier: "REGULAR", cents: 100_00 },
    { quantity: 2, tier: "DUO", cents: 90_00 },
    { quantity: 9, tier: "DUO", cents: 90_00 },
    { quantity: 10, tier: "WHOLESALE", cents: 75_00 },
    { quantity: 99, tier: "WHOLESALE", cents: 75_00 },
  ] as const)(
    "aplica $tier para $quantity unidades del mismo producto",
    ({ quantity, tier, cents }) => {
      expect(priceForQuantity(product, quantity)).toMatchObject({
        tier,
        unitPriceCents: cents,
      });
    },
  );

  it("normaliza cantidades decimales o menores de uno sin usar punto flotante para dinero", () => {
    expect(priceForQuantity(product, 2.9)?.tier).toBe("DUO");
    expect(priceForQuantity(product, 0)?.tier).toBe("REGULAR");
    expect(Number.isInteger(priceForQuantity(product, 10)?.unitPriceCents)).toBe(true);
  });
});

describe("productQuantity", () => {
  it("suma variantes del mismo producto para decidir el nivel de precio", () => {
    const lines = [
      { productId: 101, variant: "M", quantity: 4 },
      { productId: 101, variant: "L", quantity: 6 },
      { productId: 202, quantity: 20 },
    ];

    expect(productQuantity(lines, 101)).toBe(10);
    expect(priceForQuantity(product, productQuantity(lines, 101))?.tier).toBe("WHOLESALE");
  });

  it("mantiene independientes las cantidades de productos distintos", () => {
    expect(
      productQuantity(
        [
          { productId: 101, quantity: 1 },
          { productId: 202, quantity: 10 },
        ],
        101,
      ),
    ).toBe(1);
  });
});

describe("tierLabel", () => {
  it("devuelve etiquetas comerciales claras", () => {
    expect(tierLabel("REGULAR")).toBe("Precio regular");
    expect(tierLabel("DUO")).toBe("Precio dúo");
    expect(tierLabel("WHOLESALE")).toBe("Precio mayorista");
  });
});
