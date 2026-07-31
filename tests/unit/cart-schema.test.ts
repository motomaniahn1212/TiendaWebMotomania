import { describe, expect, it, vi } from "vitest";
import {
  CART_STORAGE_KEY,
  cartLineKey,
  cartLineSchema,
  readCartFromStorage,
} from "@/features/cart/cart-schema";

const LEGACY_KEY = "motomania-cart-v2";

function storageWith(entries: Record<string, string>) {
  const values = new Map(Object.entries(entries));
  return {
    getItem: vi.fn((key: string) => values.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => {
      values.set(key, value);
    }),
  };
}

describe("cartLineSchema", () => {
  it("acepta únicamente identificadores y cantidades seguras", () => {
    expect(cartLineSchema.parse({ productId: "42", quantity: "2", variant: " M " })).toEqual({
      productId: 42,
      quantity: 2,
      variant: "M",
    });
    expect(cartLineSchema.safeParse({ productId: 0, quantity: 1 }).success).toBe(false);
    expect(cartLineSchema.safeParse({ productId: 3_000_000_000, quantity: 1 }).success).toBe(false);
    expect(cartLineSchema.safeParse({ productId: 1, quantity: 0 }).success).toBe(false);
    expect(cartLineSchema.safeParse({ productId: 1, quantity: 100 }).success).toBe(false);
  });

  it("separa líneas por producto y variante", () => {
    expect(cartLineKey({ productId: 7 })).toBe("7:");
    expect(cartLineKey({ productId: 7, variant: "M" })).toBe("7:M");
    expect(cartLineKey({ productId: 7, variant: "L" })).not.toBe(
      cartLineKey({ productId: 7, variant: "M" }),
    );
  });
});

describe("readCartFromStorage", () => {
  it("recupera el formato vigente sin reescribirlo", () => {
    const storage = storageWith({
      [CART_STORAGE_KEY]: JSON.stringify({
        version: 3,
        lines: [{ productId: 10, variant: "XL", quantity: 2 }],
      }),
    });

    expect(readCartFromStorage(storage)).toEqual({
      version: 3,
      lines: [{ productId: 10, variant: "XL", quantity: 2 }],
    });
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it("migra líneas válidas de v2 y descarta registros corruptos", () => {
    const storage = storageWith({
      [LEGACY_KEY]: JSON.stringify([
        { id: 10, size: "L", qty: 2, ignoredPrice: 999_999 },
        { id: -1, size: "M", qty: 2 },
        { id: 11, qty: 0 },
        null,
      ]),
    });

    expect(readCartFromStorage(storage)).toEqual({
      version: 3,
      lines: [{ productId: 10, variant: "L", quantity: 2 }],
    });
    expect(storage.setItem).toHaveBeenCalledOnce();
    const [savedKey, savedValue] = storage.setItem.mock.calls[0] ?? [];
    expect(savedKey).toBe(CART_STORAGE_KEY);
    expect(JSON.parse(savedValue ?? "{}")).toEqual({
      version: 3,
      lines: [{ productId: 10, variant: "L", quantity: 2 }],
    });
  });

  it("se recupera con un carrito vacío ante JSON inválido", () => {
    const storage = storageWith({ [CART_STORAGE_KEY]: "{no-es-json" });
    expect(readCartFromStorage(storage)).toEqual({ version: 3, lines: [] });
  });

  it("descarta precios y campos adicionales persistidos por el navegador", () => {
    const storage = storageWith({
      [CART_STORAGE_KEY]: JSON.stringify({
        version: 3,
        lines: [
          {
            productId: 10,
            quantity: 1,
            unitPriceCents: 1,
            totalCents: 1,
          },
        ],
      }),
    });

    expect(readCartFromStorage(storage)).toEqual({
      version: 3,
      lines: [{ productId: 10, quantity: 1 }],
    });
  });
});
