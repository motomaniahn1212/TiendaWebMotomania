import type { PublicCatalogProduct, PublicPriceTier } from "./catalog-schema";

export function priceForQuantity(product: PublicCatalogProduct, quantity: number) {
  const safeQuantity = Math.max(1, Math.floor(quantity));
  const candidates = [...product.prices]
    .filter((price) => price.minQuantity <= safeQuantity)
    .sort((a, b) => b.minQuantity - a.minQuantity);
  return candidates[0] || product.prices.find((price) => price.tier === "REGULAR");
}

export function tierLabel(tier: PublicPriceTier["tier"]) {
  if (tier === "WHOLESALE") return "Precio mayorista";
  if (tier === "DUO") return "Precio dúo";
  return "Precio regular";
}

export function productQuantity(
  lines: Array<{ productId: number; quantity: number }>,
  productId: number,
) {
  return lines
    .filter((line) => line.productId === productId)
    .reduce((sum, line) => sum + line.quantity, 0);
}
