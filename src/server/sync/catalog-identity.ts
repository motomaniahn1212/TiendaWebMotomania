import "server-only";

import type { PublicCatalogProduct } from "@/features/catalog/domain/catalog-schema";
import { CatalogSyncError } from "./sync-error";

export type StoredProductIdentity = {
  productId: number;
  sku: string;
  slug: string;
};

function identityKey(value: string): string {
  return value.toLocaleLowerCase("en-US");
}

export function assertProductIdentitiesStable(
  products: readonly Pick<PublicCatalogProduct, "id" | "sku" | "slug">[],
  storedIdentities: readonly StoredProductIdentity[],
): void {
  const byId = new Map(storedIdentities.map((identity) => [identity.productId, identity]));
  const bySku = new Map(storedIdentities.map((identity) => [identityKey(identity.sku), identity]));
  const bySlug = new Map(
    storedIdentities.map((identity) => [identityKey(identity.slug), identity]),
  );
  const incomingSkus = new Map<string, number>();
  const incomingSlugs = new Map<string, number>();

  for (const product of products) {
    const skuKey = identityKey(product.sku);
    const slugKey = identityKey(product.slug);
    const repeatedSkuOwner = incomingSkus.get(skuKey);
    const repeatedSlugOwner = incomingSlugs.get(slugKey);
    if (
      (repeatedSkuOwner !== undefined && repeatedSkuOwner !== product.id) ||
      (repeatedSlugOwner !== undefined && repeatedSlugOwner !== product.id)
    ) {
      throw new CatalogSyncError(
        "SYNC_PRODUCT_IDENTITY_DUPLICATED",
        "El snapshot repite un SKU o slug entre IDs diferentes.",
        { status: 409, terminal: true },
      );
    }
    incomingSkus.set(skuKey, product.id);
    incomingSlugs.set(slugKey, product.id);

    const knownId = byId.get(product.id);
    if (knownId && (knownId.sku !== product.sku || knownId.slug !== product.slug)) {
      throw new CatalogSyncError(
        "SYNC_PRODUCT_IDENTITY_CHANGED",
        `El producto ${product.id} intentó cambiar su SKU o slug estable.`,
        { status: 409, terminal: true },
      );
    }

    const knownSku = bySku.get(skuKey);
    if (knownSku && knownSku.productId !== product.id) {
      throw new CatalogSyncError(
        "SYNC_PRODUCT_IDENTITY_REUSED",
        `El SKU ${product.sku} ya pertenece a otro ID histórico.`,
        { status: 409, terminal: true },
      );
    }

    const knownSlug = bySlug.get(slugKey);
    if (knownSlug && knownSlug.productId !== product.id) {
      throw new CatalogSyncError(
        "SYNC_PRODUCT_IDENTITY_REUSED",
        `El slug ${product.slug} ya pertenece a otro ID histórico.`,
        { status: 409, terminal: true },
      );
    }
  }
}
