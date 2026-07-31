import type { PublicCatalogProduct } from "./catalog-schema";

type ProductVariant = PublicCatalogProduct["variants"][number];

export function getPublicProductVariants(
  categorySlug: string,
  variants: readonly ProductVariant[],
): ProductVariant[] {
  if (categorySlug.toLocaleLowerCase("es-HN") !== "cascos") return [...variants];

  return variants.filter((variant) => variant.type !== "SIZE");
}
