import { describe, expect, it } from "vitest";
import { validateProductionEnvironment } from "@/config/production-environment";

const validEnvironment = {
  NEXT_PUBLIC_SITE_URL: "https://motomania.example",
  DATABASE_URL: "mysql://web:secret@db.example/catalog?ssl=true",
  CATALOG_SYNC_SECRET: "s".repeat(32),
  CATALOG_FULL_SYNC_MIN_PRODUCTS: "4000",
  CATALOG_FULL_SYNC_MAX_DROP_PERCENT: "20",
  TRUSTED_PROXY_HOPS: "1",
};

describe("production environment", () => {
  it("acepta la configuración mínima segura", () => {
    expect(validateProductionEnvironment(validEnvironment)).toEqual([]);
  });

  it("falla de forma cerrada sin base, HTTPS ni secreto de sincronización", () => {
    const errors = validateProductionEnvironment({
      NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
    });

    expect(errors).toEqual(
      expect.arrayContaining([
        "NEXT_PUBLIC_SITE_URL debe usar HTTPS en producción.",
        "NEXT_PUBLIC_SITE_URL no puede apuntar a localhost en producción.",
        "Falta DATABASE_URL para el catálogo público.",
        "CATALOG_SYNC_SECRET debe contener al menos 32 bytes.",
        "CATALOG_FULL_SYNC_MIN_PRODUCTS debe ser un entero entre 1 y 100000.",
        "CATALOG_FULL_SYNC_MAX_DROP_PERCENT debe ser un entero entre 0 y 50.",
        "TRUSTED_PROXY_HOPS debe ser un entero entre 1 y 5.",
      ]),
    );
  });

  it("exige una sal privada cuando MotoBot usa OpenAI", () => {
    const errors = validateProductionEnvironment({
      ...validEnvironment,
      OPENAI_API_KEY: "sk-example",
    });

    expect(errors).toContain("ASSISTANT_SAFETY_SALT debe contener al menos 32 bytes.");
  });

  it("permite explícitamente el catálogo demo solo para validaciones locales", () => {
    expect(
      validateProductionEnvironment({
        CATALOG_ALLOW_DEMO: "true",
        NEXT_PUBLIC_SITE_URL: "http://127.0.0.1:3000",
      }),
    ).toEqual([]);
  });

  it("nunca permite el bypass demo en un dominio público", () => {
    const errors = validateProductionEnvironment({
      CATALOG_ALLOW_DEMO: "true",
      NEXT_PUBLIC_SITE_URL: "https://catalogo.example",
    });

    expect(errors).toContain("CATALOG_ALLOW_DEMO solo se permite en CI o con una URL local.");
    expect(errors).toContain("Falta DATABASE_URL para el catálogo público.");
  });
});
