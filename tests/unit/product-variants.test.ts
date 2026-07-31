import { describe, expect, it } from "vitest";
import { getPublicProductVariants } from "@/features/catalog/domain/product-variants";

const variants = [
  {
    code: "M",
    label: "M",
    type: "SIZE" as const,
    availability: "AVAILABLE" as const,
    position: 0,
  },
  {
    code: "ROJO",
    label: "Rojo",
    type: "COLOR" as const,
    availability: "AVAILABLE" as const,
    position: 1,
  },
];

describe("public product variants", () => {
  it("oculta las tallas de los cascos y conserva otras opciones", () => {
    expect(getPublicProductVariants("cascos", variants)).toEqual([variants[1]]);
  });

  it("conserva las tallas en otras categorías", () => {
    expect(getPublicProductVariants("guantes", variants)).toEqual(variants);
  });
});
