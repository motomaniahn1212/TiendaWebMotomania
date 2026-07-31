import { afterEach, describe, expect, it, vi } from "vitest";

import { GET } from "@/app/api/health/route";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("health route", () => {
  it("falla cerrado cuando MySQL falta y demo no está permitido", async () => {
    vi.stubEnv("DATABASE_URL", "");
    vi.stubEnv("CATALOG_ALLOW_DEMO", "false");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://catalog.example.test");

    const response = await GET();
    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toMatchObject({ status: "unavailable" });
  });

  it("permite el health check del demo local explícito", async () => {
    vi.stubEnv("DATABASE_URL", "");
    vi.stubEnv("CATALOG_ALLOW_DEMO", "true");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "http://127.0.0.1:3000");

    const response = await GET();
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ status: "ok" });
  });
});
