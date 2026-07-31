import { describe, expect, it } from "vitest";

import { loadCatalogSyncToolConfig } from "../../tools/catalog-sync/config";

function environment(overrides: Partial<NodeJS.ProcessEnv> = {}): NodeJS.ProcessEnv {
  return {
    NODE_ENV: "test",
    RMS_SQL_SERVER: "sql.example.test",
    RMS_SQL_PORT: "1433",
    RMS_SQL_DATABASE: "catalog",
    RMS_SQL_USER: "readonly",
    RMS_SQL_PASSWORD: "unused-test-password",
    RMS_SQL_PUBLIC_VIEW: "dbo.WebCatalogPublic",
    RMS_IMAGE_SOURCE_ROOT: "C:\\private\\source",
    CATALOG_IMAGE_OUTPUT_DIR: "C:\\private\\published",
    CATALOG_IMAGE_PUBLIC_BASE_URL: "https://cdn.example.test/products/",
    CATALOG_SYNC_BASE_URL: "https://catalog.example.test/",
    CATALOG_SYNC_SECRET: "x".repeat(32),
    ...overrides,
  };
}

describe("configuración del agente privado", () => {
  it("falla cerrado si una sincronización real no declara publicación de imágenes", () => {
    expect(() =>
      loadCatalogSyncToolConfig({
        requireRemote: true,
        environment: environment(),
      }),
    ).toThrow(/CATALOG_IMAGE_PUBLICATION_MODE/i);
  });

  it("acepta únicamente el directorio publicado y verificable explícito", () => {
    const config = loadCatalogSyncToolConfig({
      requireRemote: true,
      environment: environment({
        CATALOG_IMAGE_PUBLICATION_MODE: "http-verified-directory",
      }),
    });

    expect(config.images.publicationMode).toBe("http-verified-directory");
    expect(config.images.publicBaseUrl).toBe("https://cdn.example.test/products/");
  });

  it("permite diagnóstico sin afirmar que los archivos ya son públicos", () => {
    const config = loadCatalogSyncToolConfig({
      requireRemote: false,
      environment: environment({
        CATALOG_SYNC_BASE_URL: undefined,
        CATALOG_SYNC_SECRET: undefined,
      }),
    });

    expect(config.images.publicationMode).toBeUndefined();
    expect(config.remote).toBeUndefined();
  });
});
