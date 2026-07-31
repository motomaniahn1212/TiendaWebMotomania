import { describe, expect, it, vi } from "vitest";

import type { PublicProductImage } from "../../src/features/catalog/domain/catalog-schema";
import { createImagePublicationGate } from "../../tools/catalog-sync/image-publication";

function image(url: string): PublicProductImage {
  return {
    url,
    altText: "Imagen pública",
    width: 480,
    height: 480,
    format: "webp",
    position: 0,
    contentHash: "a".repeat(64),
  };
}

describe("puerta de publicación de imágenes", () => {
  it("confirma por HTTPS y elimina URLs duplicadas", async () => {
    const fetchImplementation = vi.fn(async () => {
      return new Response(null, {
        status: 200,
        headers: { "content-type": "image/webp" },
      });
    }) as unknown as typeof fetch;
    const gate = createImagePublicationGate({
      mode: "http-verified-directory",
      publicBaseUrl: "https://cdn.example.com/products/",
      fetchImplementation,
    });

    await expect(
      gate.assertPublished([
        image("https://cdn.example.com/products/a.webp"),
        image("https://cdn.example.com/products/a.webp"),
      ]),
    ).resolves.toEqual({ checkedUrls: 1 });
    expect(fetchImplementation).toHaveBeenCalledTimes(1);
  });

  it("falla cerrado cuando el CDN no confirma el archivo", async () => {
    const fetchImplementation = vi.fn(async () => {
      return new Response(null, { status: 404 });
    }) as unknown as typeof fetch;
    const gate = createImagePublicationGate({
      mode: "http-verified-directory",
      publicBaseUrl: "https://cdn.example.com/products/",
      fetchImplementation,
    });

    await expect(
      gate.assertPublished([image("https://cdn.example.com/products/missing.webp")]),
    ).rejects.toThrow(/no se publicará/i);
    expect(fetchImplementation).toHaveBeenCalledTimes(3);
  });

  it("rechaza URLs ajenas a la base configurada antes de consultar la red", async () => {
    const fetchImplementation = vi.fn() as unknown as typeof fetch;
    const gate = createImagePublicationGate({
      mode: "http-verified-directory",
      publicBaseUrl: "https://cdn.example.com/products/",
      fetchImplementation,
    });

    await expect(
      gate.assertPublished([image("https://other.example.com/products/a.webp")]),
    ).rejects.toThrow(/fuera de la URL base/i);
    expect(fetchImplementation).not.toHaveBeenCalled();
  });
});
