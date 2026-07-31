import type { PublicCatalogProduct } from "../../src/features/catalog/domain/catalog-schema";
import { canonicalStringify } from "../../src/server/sync/checksum";
import type { ImageOptimizationStats } from "./image-optimizer";

const MAX_DATABASE_BYTES = 1.5 * 1_024 ** 3;
const MAX_IMAGE_BYTES = 35 * 1_024 ** 3;
const CONSERVATIVE_DATABASE_OVERHEAD = 3;

export interface CatalogDiagnostic {
  productCount: number;
  categoryCount: number;
  variantCount: number;
  imageVariantCount: number;
  publicPayloadBytes: number;
  estimatedDatabaseBytes: number;
  optimizedImageBytes: number;
  databaseWithinBudget: boolean;
  imagesWithinBudget: boolean;
}

export function diagnoseCatalog(
  products: readonly PublicCatalogProduct[],
  imageStats: ImageOptimizationStats,
): CatalogDiagnostic {
  const publicPayloadBytes = Buffer.byteLength(canonicalStringify(products), "utf8");
  const estimatedDatabaseBytes = publicPayloadBytes * CONSERVATIVE_DATABASE_OVERHEAD;
  return {
    productCount: products.length,
    categoryCount: new Set(products.map((product) => product.category.slug)).size,
    variantCount: products.reduce((total, product) => total + product.variants.length, 0),
    imageVariantCount: products.reduce((total, product) => total + product.images.length, 0),
    publicPayloadBytes,
    estimatedDatabaseBytes,
    optimizedImageBytes: imageStats.optimizedBytes,
    databaseWithinBudget: estimatedDatabaseBytes < MAX_DATABASE_BYTES,
    imagesWithinBudget: imageStats.optimizedBytes < MAX_IMAGE_BYTES,
  };
}

export function assertCatalogWithinBudgets(diagnostic: CatalogDiagnostic): void {
  if (!diagnostic.databaseWithinBudget) {
    throw new Error("La réplica pública estimada supera el límite preventivo de 1.5 GB.");
  }
  if (!diagnostic.imagesWithinBudget) {
    throw new Error("Las imágenes optimizadas superan el límite preventivo de 35 GB.");
  }
}
