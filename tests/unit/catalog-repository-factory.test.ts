import { describe, expect, it } from "vitest";

import { demoProducts } from "@/data/demo-products";
import { createCatalogRepository } from "@/server/repositories/catalog-repository";

describe("catalog repository factory", () => {
  it("falla cerrado sin MySQL aunque se omita el wrapper de arranque", () => {
    expect(() =>
      createCatalogRepository({
        demoProducts,
        environment: {
          NODE_ENV: "production",
          NEXT_PUBLIC_SITE_URL: "https://catalog.example.test",
        },
      }),
    ).toThrow(/falta database_url/i);
  });

  it("no permite demo en un dominio público ni siquiera con opt-in", () => {
    expect(() =>
      createCatalogRepository({
        demoProducts,
        environment: {
          NODE_ENV: "test",
          CATALOG_ALLOW_DEMO: "true",
          NEXT_PUBLIC_SITE_URL: "https://catalog.example.test",
        },
      }),
    ).toThrow(/catálogo demo/i);
  });

  it("permite demo únicamente con opt-in y URL loopback", async () => {
    const repository = createCatalogRepository({
      demoProducts,
      environment: {
        NODE_ENV: "test",
        CATALOG_ALLOW_DEMO: "true",
        NEXT_PUBLIC_SITE_URL: "http://127.0.0.1:3000",
      },
    });

    await expect(repository.list({ page: 1, pageSize: 4 })).resolves.toMatchObject({
      page: 1,
      pageSize: 4,
    });
  });
});
