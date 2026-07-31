import { afterEach, describe, expect, it, vi } from "vitest";

import { onRequestError } from "@/instrumentation";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("production request error logging", () => {
  it("no registra mensajes de adaptador ni rutas concretas en producción", () => {
    vi.stubEnv("NODE_ENV", "production");
    const logger = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const error = Object.assign(new Error("mysql://usuario:secreto@db.internal/catalog"), {
      code: "P1001",
      digest: "safe-digest_123",
    });

    onRequestError(
      error,
      {
        method: "GET",
        path: "/productos/sku-privado?token=no-registrar",
      } as Parameters<typeof onRequestError>[1],
      {
        routePath: "/productos/[slug]",
        routeType: "render",
        revalidateReason: undefined,
      } as Parameters<typeof onRequestError>[2],
    );

    const serialized = String(logger.mock.calls[0]?.[1]);
    expect(serialized).toContain('"code":"P1001"');
    expect(serialized).toContain('"route":"/productos/[slug]"');
    expect(serialized).not.toContain("secreto");
    expect(serialized).not.toContain("sku-privado");
    expect(serialized).not.toContain("token");
  });
});
