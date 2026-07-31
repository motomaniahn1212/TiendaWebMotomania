import type { PublicProductImage } from "@/features/catalog/domain/catalog-schema";

export function firstCatalogImagePosition(images: readonly PublicProductImage[]): number | null {
  return images.length ? Math.min(...images.map((image) => image.position)) : null;
}

export function catalogImagePositions(images: readonly PublicProductImage[]): number[] {
  return [...new Set(images.map((image) => image.position))].sort((left, right) => left - right);
}

export function catalogImagesAtPosition(
  images: readonly PublicProductImage[],
  position: number,
): PublicProductImage[] {
  return images
    .filter((image) => image.position === position)
    .sort((left, right) => left.width - right.width || left.format.localeCompare(right.format));
}

export function largestCatalogImage(
  images: readonly PublicProductImage[],
  position: number | null = firstCatalogImagePosition(images),
): PublicProductImage | null {
  if (position === null) return null;
  const candidates = catalogImagesAtPosition(images, position);
  return candidates.filter((image) => image.format === "webp").at(-1) ?? candidates.at(-1) ?? null;
}

export function smallestCatalogImage(
  images: readonly PublicProductImage[],
  position: number | null = firstCatalogImagePosition(images),
): PublicProductImage | null {
  if (position === null) return null;
  const candidates = catalogImagesAtPosition(images, position);
  return candidates.find((image) => image.format === "webp") ?? candidates[0] ?? null;
}
