import { z } from "zod";
import {
  CART_STORAGE_KEY,
  cartLineKey,
  type CartLine,
  type StoredCart,
} from "@/features/cart/cart-types";
import { readCartFromStorage } from "@/features/cart/cart-storage";
import { MAX_PRODUCT_ID } from "@/features/catalog/domain/catalog-limits";

export const cartLineSchema = z.object({
  productId: z.coerce.number().int().positive().max(MAX_PRODUCT_ID),
  quantity: z.coerce.number().int().min(1).max(99),
  variant: z.string().trim().max(64).optional(),
});

export const cartSchema = z.object({
  version: z.literal(3),
  lines: z.array(cartLineSchema).max(100),
});

export { CART_STORAGE_KEY, cartLineKey, readCartFromStorage };
export type { CartLine, StoredCart };
