import { describe, expect, it } from "vitest";
import { assessCartLines, availableProductQuantity } from "@/features/cart/cart-validation";
import { priceForQuantity } from "@/features/catalog/domain/pricing";
import { makeCatalogProduct } from "./catalog-fixture";

describe("cart catalog validation", () => {
  it("no permite que una variante inválida active un precio por volumen", () => {
    const product = makeCatalogProduct();
    const assessed = assessCartLines(
      [
        { productId: product.id, variant: "M", quantity: 1 },
        { productId: product.id, variant: "RETIRADA", quantity: 9 },
      ],
      [product],
    );

    expect(assessed[0]).toMatchObject({ valid: true, validProductQuantity: 1 });
    expect(assessed[1]).toMatchObject({ valid: false, validProductQuantity: 1 });
    expect(priceForQuantity(product, assessed[0]!.validProductQuantity)?.tier).toBe("REGULAR");
  });

  it("suma únicamente opciones vigentes del mismo producto", () => {
    const product = makeCatalogProduct({
      variants: [
        {
          code: "M",
          label: "M",
          type: "SIZE",
          availability: "AVAILABLE",
          position: 0,
        },
        {
          code: "L",
          label: "L",
          type: "SIZE",
          availability: "UNAVAILABLE",
          position: 1,
        },
      ],
    });
    const lines = [
      { productId: product.id, variant: "M", quantity: 2 },
      { productId: product.id, variant: "L", quantity: 10 },
    ];

    expect(availableProductQuantity(product, lines)).toBe(2);
  });

  it("rechaza opciones inventadas en productos sin variantes", () => {
    const product = makeCatalogProduct({ variants: [] });

    expect(
      assessCartLines([{ productId: product.id, variant: "M", quantity: 2 }], [product])[0]?.valid,
    ).toBe(false);
  });
});
