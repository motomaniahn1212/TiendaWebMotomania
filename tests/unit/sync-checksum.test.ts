import { describe, expect, it } from "vitest";

import { calculateProductsChecksum, canonicalStringify } from "../../src/server/sync/checksum";
import { makeCatalogProduct } from "./catalog-fixture";

describe("checksum de catálogo", () => {
  it("ordena claves de objetos de forma determinista", () => {
    expect(canonicalStringify({ z: 1, a: { y: 2, b: 3 } })).toBe('{"a":{"b":3,"y":2},"z":1}');
  });

  it("produce el mismo checksum sin importar el orden de productos", () => {
    const first = makeCatalogProduct();
    const second = makeCatalogProduct({
      id: 102,
      sku: "SKU-102",
      slug: "producto-102",
    });
    expect(calculateProductsChecksum([first, second])).toBe(
      calculateProductsChecksum([second, first]),
    );
  });

  it("cambia si cambia un precio", () => {
    const original = makeCatalogProduct();
    const changed = makeCatalogProduct({
      prices: [
        {
          tier: "REGULAR",
          minQuantity: 1,
          unitPriceCents: 299_900,
        },
        {
          tier: "DUO",
          minQuantity: 2,
          unitPriceCents: 280_000,
        },
        {
          tier: "WHOLESALE",
          minQuantity: 10,
          unitPriceCents: 250_000,
        },
      ],
    });
    expect(calculateProductsChecksum([original])).not.toBe(calculateProductsChecksum([changed]));
  });
});
