import {
  publicCatalogProductSchema,
  type PublicCatalogProduct,
} from "../../src/features/catalog/domain/catalog-schema";
import {
  optimizeSourceImage,
  type ImageOptimizationStats,
  type OptimizeImageOptions,
} from "./image-optimizer";
import type { SourceCatalogProduct } from "./source-schema";

export interface PublicCatalogBuild {
  products: PublicCatalogProduct[];
  imageStats: ImageOptimizationStats;
}

function mergeStats(target: ImageOptimizationStats, source: ImageOptimizationStats): void {
  target.sourceBytes += source.sourceBytes;
  target.optimizedBytes += source.optimizedBytes;
  target.generatedFiles += source.generatedFiles;
  target.reusedFiles += source.reusedFiles;
}

export async function buildPublicCatalog(
  sourceProducts: readonly SourceCatalogProduct[],
  imageOptions: OptimizeImageOptions,
  concurrency = 4,
): Promise<PublicCatalogBuild> {
  const products = new Array<PublicCatalogProduct>(sourceProducts.length);
  const imageStats: ImageOptimizationStats = {
    sourceBytes: 0,
    optimizedBytes: 0,
    generatedFiles: 0,
    reusedFiles: 0,
  };
  let nextIndex = 0;

  async function worker(): Promise<void> {
    while (true) {
      const index = nextIndex;
      nextIndex += 1;
      const sourceProduct = sourceProducts[index];
      if (!sourceProduct) {
        return;
      }

      const productImages = [];
      for (const sourceImage of sourceProduct.images) {
        const optimized = await optimizeSourceImage(sourceImage, imageOptions);
        productImages.push(...optimized.images);
        mergeStats(imageStats, optimized.stats);
      }

      products[index] = publicCatalogProductSchema.parse({
        id: sourceProduct.id,
        sku: sourceProduct.sku,
        slug: sourceProduct.slug,
        name: sourceProduct.name,
        description: sourceProduct.description,
        category: sourceProduct.category,
        status: sourceProduct.status,
        availability: sourceProduct.availability,
        featured: sourceProduct.featured,
        compareAtPriceCents: sourceProduct.compareAtPriceCents,
        badge: sourceProduct.badge,
        variants: sourceProduct.variants,
        prices: sourceProduct.prices,
        images: productImages,
        sourceUpdatedAt: sourceProduct.sourceUpdatedAt,
      });
    }
  }

  await Promise.all(
    Array.from({ length: Math.max(1, Math.min(concurrency, sourceProducts.length || 1)) }, () =>
      worker(),
    ),
  );

  return {
    products,
    imageStats,
  };
}
