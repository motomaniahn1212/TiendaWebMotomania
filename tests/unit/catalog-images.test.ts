import { describe, expect, it } from "vitest";
import type { PublicProductImage } from "@/features/catalog/domain/catalog-schema";
import {
  catalogImagePositions,
  catalogImagesAtPosition,
  largestCatalogImage,
  smallestCatalogImage,
} from "@/features/catalog/domain/images";

const hash = "a".repeat(64);
const images: PublicProductImage[] = [
  {
    url: "https://cdn.example/p-480.webp",
    altText: "Producto",
    width: 480,
    height: 320,
    format: "webp",
    position: 0,
    contentHash: hash,
  },
  {
    url: "https://cdn.example/p-1440.avif",
    altText: "Producto",
    width: 1_440,
    height: 960,
    format: "avif",
    position: 0,
    contentHash: hash,
  },
  {
    url: "https://cdn.example/p-1440.webp",
    altText: "Producto",
    width: 1_440,
    height: 960,
    format: "webp",
    position: 0,
    contentHash: hash,
  },
  {
    url: "https://cdn.example/side-960.webp",
    altText: "Producto de lado",
    width: 960,
    height: 640,
    format: "webp",
    position: 1,
    contentHash: "b".repeat(64),
  },
];

describe("catalog image variants", () => {
  it("ordena posiciones y variantes responsive", () => {
    expect(catalogImagePositions(images)).toEqual([0, 1]);
    expect(catalogImagesAtPosition(images, 0).map((image) => image.width)).toEqual([
      480, 1_440, 1_440,
    ]);
  });

  it("usa la variante WebP más grande como fallback", () => {
    expect(largestCatalogImage(images)?.url).toBe("https://cdn.example/p-1440.webp");
  });

  it("usa la variante WebP más pequeña para miniaturas", () => {
    expect(smallestCatalogImage(images)?.url).toBe("https://cdn.example/p-480.webp");
  });
});
