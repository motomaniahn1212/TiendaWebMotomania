export interface CartLine {
  productId: number;
  quantity: number;
  variant?: string;
}

export interface StoredCart {
  version: 3;
  lines: CartLine[];
}

export const CART_STORAGE_KEY = "motomania-cart-v3";

export function cartLineKey(line: Pick<CartLine, "productId" | "variant">) {
  return `${line.productId}:${line.variant || ""}`;
}
