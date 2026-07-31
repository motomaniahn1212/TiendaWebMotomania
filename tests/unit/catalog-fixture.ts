import {
  publicCatalogProductSchema,
  type PublicCatalogProduct,
} from "../../src/features/catalog/domain/catalog-schema";

export function makeCatalogProduct(
  overrides: Partial<PublicCatalogProduct> = {},
): PublicCatalogProduct {
  return publicCatalogProductSchema.parse({
    id: 101,
    sku: "CASCO-101",
    slug: "casco-prueba-101",
    name: "Casco de prueba",
    description: "Producto público para pruebas.",
    category: {
      slug: "cascos",
      name: "Cascos",
    },
    status: "ACTIVE",
    availability: "AVAILABLE",
    featured: false,
    compareAtPriceCents: 350_000,
    badge: "OFERTA",
    variants: [
      {
        code: "M",
        label: "M",
        type: "SIZE",
        availability: "AVAILABLE",
        position: 0,
      },
    ],
    prices: [
      {
        tier: "REGULAR",
        minQuantity: 1,
        unitPriceCents: 300_000,
      },
      {
        tier: "DUO",
        minQuantity: 2,
        unitPriceCents: 280_000,
      },
      {
        tier: "WHOLESALE",
        minQuantity: 10,
        unitPriceCents: 250_000,
      },
    ],
    images: [
      {
        url: "https://cdn.example.com/catalog/test-v1-480.webp",
        altText: "Casco de prueba",
        width: 480,
        height: 480,
        format: "webp",
        position: 0,
        contentHash: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      },
    ],
    sourceUpdatedAt: "2026-07-30T12:00:00.000Z",
    ...overrides,
  });
}
