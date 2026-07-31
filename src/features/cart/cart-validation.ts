import type { CartLine } from "./cart-types";
import type { PublicCatalogProduct } from "@/features/catalog/domain/catalog-schema";

type ProductVariant = PublicCatalogProduct["variants"][number];

export type AssessedCartLine = {
  line: CartLine;
  product: PublicCatalogProduct | undefined;
  selectedVariant: ProductVariant | undefined;
  valid: boolean;
  validProductQuantity: number;
};

function selectedVariantForLine(
  product: PublicCatalogProduct | undefined,
  line: CartLine,
): ProductVariant | undefined {
  if (!product || !line.variant) return undefined;
  return product.variants.find((variant) => variant.code === line.variant);
}

function isLineAvailable(
  product: PublicCatalogProduct | undefined,
  line: CartLine,
  selectedVariant: ProductVariant | undefined,
): boolean {
  if (!product || product.availability === "UNAVAILABLE") return false;
  if (product.variants.length === 0) return !line.variant;
  return Boolean(selectedVariant && selectedVariant.availability !== "UNAVAILABLE");
}

export function assessCartLines(
  lines: readonly CartLine[],
  products: readonly PublicCatalogProduct[],
): AssessedCartLine[] {
  const byId = new Map(products.map((product) => [product.id, product]));
  const assessed = lines.map((line) => {
    const product = byId.get(line.productId);
    const selectedVariant = selectedVariantForLine(product, line);
    return {
      line,
      product,
      selectedVariant,
      valid: isLineAvailable(product, line, selectedVariant),
    };
  });
  const validQuantities = new Map<number, number>();

  for (const item of assessed) {
    if (!item.valid) continue;
    validQuantities.set(
      item.line.productId,
      (validQuantities.get(item.line.productId) ?? 0) + item.line.quantity,
    );
  }

  return assessed.map((item) => ({
    ...item,
    validProductQuantity: validQuantities.get(item.line.productId) ?? 0,
  }));
}

export function availableProductQuantity(
  product: PublicCatalogProduct,
  lines: readonly CartLine[],
): number {
  return assessCartLines(lines, [product])
    .filter((item) => item.valid)
    .reduce((total, item) => total + item.line.quantity, 0);
}
