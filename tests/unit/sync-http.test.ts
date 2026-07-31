import { beforeEach, describe, expect, it, vi } from "vitest";

import { createSyncSignatureHeaders } from "../../src/server/security/sync-signature";

const { consumeSyncRequestNonce } = vi.hoisted(() => ({
  consumeSyncRequestNonce: vi.fn(),
}));

vi.mock("../../src/server/sync/catalog-sync-service", () => ({
  consumeSyncRequestNonce,
}));

import { readAuthenticatedSyncBody } from "../../src/server/sync/http";

const TEST_SECRET = "s".repeat(32);

function signedStreamingRequest(rawBody: string | Uint8Array): Request {
  const bytes = typeof rawBody === "string" ? new TextEncoder().encode(rawBody) : rawBody;
  const signedText =
    typeof rawBody === "string"
      ? rawBody
      : new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(rawBody);
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      const middle = Math.floor(bytes.byteLength / 2);
      controller.enqueue(bytes.slice(0, middle));
      controller.enqueue(bytes.slice(middle));
      controller.close();
    },
  });
  return new Request("https://catalog.example.test/api/internal/catalog-sync/start", {
    method: "POST",
    headers: createSyncSignatureHeaders({
      secret: TEST_SECRET,
      method: "POST",
      pathname: "/api/internal/catalog-sync/start",
      rawBody: signedText,
    }),
    body,
    duplex: "half",
  } as RequestInit & { duplex: "half" });
}

function blockedSignedRequest(rawBody: string): {
  request: Request;
  release: () => void;
} {
  const bytes = new TextEncoder().encode(rawBody);
  let release = () => undefined;
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(bytes.slice(0, 1));
      release = () => {
        controller.enqueue(bytes.slice(1));
        controller.close();
      };
    },
  });
  return {
    request: new Request("https://catalog.example.test/api/internal/catalog-sync/start", {
      method: "POST",
      headers: createSyncSignatureHeaders({
        secret: TEST_SECRET,
        method: "POST",
        pathname: "/api/internal/catalog-sync/start",
        rawBody,
      }),
      body,
      duplex: "half",
    } as RequestInit & { duplex: "half" }),
    release: () => release(),
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("CATALOG_SYNC_SECRET", TEST_SECRET);
});

describe("body autenticado de sincronización", () => {
  it("conserva el texto exacto antes de verificar HMAC", async () => {
    const rawBody = '{\n  "mensaje": "catálogo válido" \n}';

    await expect(readAuthenticatedSyncBody(signedStreamingRequest(rawBody))).resolves.toBe(rawBody);
    expect(consumeSyncRequestNonce).toHaveBeenCalledTimes(1);
  });

  it("mapea el exceso real del stream a CatalogSyncError 413", async () => {
    const oversized = new Uint8Array(8 * 1_024 * 1_024 + 1);
    oversized.fill(0x20);

    await expect(
      readAuthenticatedSyncBody(signedStreamingRequest(oversized)),
    ).rejects.toMatchObject({
      name: "CatalogSyncError",
      code: "SYNC_BODY_TOO_LARGE",
      status: 413,
    });
    expect(consumeSyncRequestNonce).toHaveBeenCalledTimes(1);
  });

  it("rechaza una carga sin firma antes de leer un body inválido", async () => {
    const invalidUtf8 = Uint8Array.from([0xc3, 0x28]);
    const request = new Request("https://catalog.example.test/api/internal/catalog-sync/start", {
      method: "POST",
      headers: {
        "content-type": "application/json",
      },
      body: invalidUtf8,
    });

    await expect(readAuthenticatedSyncBody(request)).rejects.toMatchObject({
      name: "SyncAuthenticationError",
      code: "SYNC_TIMESTAMP_INVALID",
      status: 401,
    });
    expect(consumeSyncRequestNonce).not.toHaveBeenCalled();
  });

  it("rechaza una tercera carga simultánea antes de retener otro body", async () => {
    const first = blockedSignedRequest("{}");
    const second = blockedSignedRequest("{}");
    const firstRead = readAuthenticatedSyncBody(first.request);
    const secondRead = readAuthenticatedSyncBody(second.request);

    try {
      await expect(readAuthenticatedSyncBody(signedStreamingRequest("{}"))).rejects.toMatchObject({
        name: "CatalogSyncError",
        code: "SYNC_INGRESS_BUSY",
        status: 429,
      });
    } finally {
      first.release();
      second.release();
    }
    await expect(Promise.all([firstRead, secondRead])).resolves.toEqual(["{}", "{}"]);
  });
});
