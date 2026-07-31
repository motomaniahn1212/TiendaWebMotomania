import type { PublicProductImage } from "@/features/catalog/domain/catalog-schema";
import {
  catalogImagesAtPosition,
  firstCatalogImagePosition,
  largestCatalogImage,
} from "@/features/catalog/domain/images";

function sourceSet(images: readonly PublicProductImage[], format: "avif" | "webp"): string {
  return images
    .filter((image) => image.format === format)
    .map((image) => `${image.url} ${image.width}w`)
    .join(", ");
}

export function CatalogImage({
  images,
  position = firstCatalogImagePosition(images),
  alt,
  sizes,
  eager = false,
}: {
  images: readonly PublicProductImage[];
  position?: number | null;
  alt?: string;
  sizes: string;
  eager?: boolean;
}) {
  if (position === null) return null;
  const candidates = catalogImagesAtPosition(images, position);
  const fallback = largestCatalogImage(candidates, position);
  if (!fallback) return null;
  const avif = sourceSet(candidates, "avif");
  const webp = sourceSet(candidates, "webp");

  return (
    <picture className="catalog-picture">
      {avif ? <source type="image/avif" srcSet={avif} sizes={sizes} /> : null}
      {webp ? <source type="image/webp" srcSet={webp} sizes={sizes} /> : null}
      <img
        src={fallback.url}
        alt={alt ?? fallback.altText}
        width={fallback.width}
        height={fallback.height}
        sizes={sizes}
        loading={eager ? "eager" : "lazy"}
        fetchPriority={eager ? "high" : "auto"}
        decoding="async"
      />
    </picture>
  );
}
