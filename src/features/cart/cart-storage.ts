import { CART_STORAGE_KEY, type CartLine, type StoredCart } from "@/features/cart/cart-types";
import { MAX_PRODUCT_ID } from "@/features/catalog/domain/catalog-limits";

const LEGACY_CART_STORAGE_KEY = "motomania-cart-v2";
const MAX_CART_LINES = 100;

function parsePositiveInteger(value: unknown, maximum = Number.MAX_SAFE_INTEGER): number | null {
  const parsed =
    typeof value === "number" || typeof value === "string" ? Number(value) : Number.NaN;
  return Number.isInteger(parsed) && parsed > 0 && parsed <= maximum ? parsed : null;
}

function parseCartLine(value: unknown): CartLine | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  const productId = parsePositiveInteger(record.productId, MAX_PRODUCT_ID);
  const quantity = parsePositiveInteger(record.quantity);
  if (productId === null || quantity === null || quantity > 99) return null;

  const variantValue = record.variant;
  if (variantValue !== undefined && typeof variantValue !== "string") return null;
  const variant = variantValue?.trim();
  if (variant && variant.length > 64) return null;

  return {
    productId,
    quantity,
    ...(variant === undefined ? {} : { variant }),
  };
}

function parseStoredCart(value: unknown): StoredCart | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  if (
    record.version !== 3 ||
    !Array.isArray(record.lines) ||
    record.lines.length > MAX_CART_LINES
  ) {
    return null;
  }

  const lines = record.lines.map(parseCartLine);
  if (lines.some((line) => line === null)) return null;
  return { version: 3, lines: lines as CartLine[] };
}

export function readCartFromStorage(storage: Pick<Storage, "getItem" | "setItem">): StoredCart {
  try {
    const current = parseStoredCart(JSON.parse(storage.getItem(CART_STORAGE_KEY) || "null"));
    if (current) return current;

    const legacy = JSON.parse(storage.getItem(LEGACY_CART_STORAGE_KEY) || "[]") as unknown;
    if (Array.isArray(legacy)) {
      const migratedLines = legacy
        .slice(0, MAX_CART_LINES)
        .map((line) => {
          if (!line || typeof line !== "object") return null;
          const record = line as Record<string, unknown>;
          return parseCartLine({
            productId: record.id,
            quantity: record.qty,
            variant: record.size || undefined,
          });
        })
        .filter((line): line is CartLine => Boolean(line));

      const migrated: StoredCart = { version: 3, lines: migratedLines };
      storage.setItem(CART_STORAGE_KEY, JSON.stringify(migrated));
      return migrated;
    }
  } catch {
    // Un carrito roto no debe impedir que la tienda cargue.
  }

  return { version: 3, lines: [] };
}

export { CART_STORAGE_KEY };
export type { CartLine, StoredCart };
