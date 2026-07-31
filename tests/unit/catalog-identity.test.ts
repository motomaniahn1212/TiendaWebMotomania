import { describe, expect, it } from "vitest";
import { assertProductIdentitiesStable } from "@/server/sync/catalog-identity";

const stored = [
  {
    productId: 101,
    sku: "CASCO-101",
    slug: "casco-prueba-101",
  },
];

describe("catalog product identity ledger", () => {
  it("acepta que el mismo ID conserve SKU y slug", () => {
    expect(() =>
      assertProductIdentitiesStable(
        [{ id: 101, sku: "CASCO-101", slug: "casco-prueba-101" }],
        stored,
      ),
    ).not.toThrow();
  });

  it("rechaza cambiar SKU o slug de un ID conocido", () => {
    expect(() =>
      assertProductIdentitiesStable(
        [{ id: 101, sku: "OTRO-101", slug: "casco-prueba-101" }],
        stored,
      ),
    ).toThrow(/cambiar su SKU o slug/i);
    expect(() =>
      assertProductIdentitiesStable([{ id: 101, sku: "CASCO-101", slug: "slug-nuevo" }], stored),
    ).toThrow(/cambiar su SKU o slug/i);
  });

  it("rechaza reciclar un SKU o slug histórico con otro ID", () => {
    expect(() =>
      assertProductIdentitiesStable([{ id: 202, sku: "CASCO-101", slug: "producto-202" }], stored),
    ).toThrow(/otro ID histórico/i);
    expect(() =>
      assertProductIdentitiesStable(
        [{ id: 202, sku: "CASCO-202", slug: "casco-prueba-101" }],
        stored,
      ),
    ).toThrow(/otro ID histórico/i);
  });

  it("rechaza identidades repetidas dentro del snapshot", () => {
    expect(() =>
      assertProductIdentitiesStable(
        [
          { id: 201, sku: "DUPLICADO", slug: "producto-201" },
          { id: 202, sku: "duplicado", slug: "producto-202" },
        ],
        [],
      ),
    ).toThrow(/repite un SKU o slug/i);
  });
});
