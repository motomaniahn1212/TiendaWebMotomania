import { createHash } from "node:crypto";

import type { PublicCatalogProduct } from "../../features/catalog/domain/catalog-schema";

type JsonPrimitive = boolean | null | number | string;
type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };

function normalizeJson(value: unknown): JsonValue {
  if (value === null || typeof value === "boolean" || typeof value === "string") {
    return value;
  }

  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      throw new TypeError("No se pueden canonizar números no finitos.");
    }
    return value;
  }

  if (Array.isArray(value)) {
    return value.map(normalizeJson);
  }

  if (typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .filter(([, entry]) => entry !== undefined)
        .sort(([left], [right]) => left.localeCompare(right, "en"))
        .map(([key, entry]) => [key, normalizeJson(entry)]),
    );
  }

  throw new TypeError(`Tipo no compatible con JSON canónico: ${typeof value}`);
}

export function canonicalStringify(value: unknown): string {
  return JSON.stringify(normalizeJson(value));
}

export function sha256Hex(value: string | Uint8Array): string {
  return createHash("sha256").update(value).digest("hex");
}

export function calculateProductsChecksum(products: readonly PublicCatalogProduct[]): string {
  const orderedProducts = [...products].sort((left, right) => left.id - right.id);
  return sha256Hex(canonicalStringify(orderedProducts));
}
