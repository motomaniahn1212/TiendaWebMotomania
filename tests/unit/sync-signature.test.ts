import { describe, expect, it } from "vitest";

import {
  createSyncSignatureHeaders,
  SyncAuthenticationError,
  verifySyncRequestHeaders,
  verifySyncRequestSignature,
} from "../../src/server/security/sync-signature";

const secret = "test-only-".repeat(4);
const timestampMs = 1_786_000_000_000;
const nonce = "3d594650-3436-4f83-bce7-59301fbf8842";
const pathname = "/api/internal/catalog-sync/start";
const rawBody = '{"mode":"FULL"}';

function signedRequest(body = rawBody): Request {
  return new Request(`https://catalog.example.com${pathname}`, {
    method: "POST",
    headers: createSyncSignatureHeaders({
      secret,
      method: "POST",
      pathname,
      rawBody,
      timestampMs,
      nonce,
    }),
    body,
  });
}

describe("firma HMAC de sincronización", () => {
  it("verifica método, ruta, timestamp, nonce y cuerpo exactos", () => {
    const verified = verifySyncRequestSignature(signedRequest(), rawBody, {
      secret,
      nowMs: timestampMs,
    });
    expect(verified.nonce).toBe(nonce);
    expect(verified.pathname).toBe(pathname);
  });

  it("autentica el hash declarado antes de leer el cuerpo", () => {
    const verified = verifySyncRequestHeaders(signedRequest(), {
      secret,
      nowMs: timestampMs,
    });

    expect(verified.bodySha256).toMatch(/^[a-f0-9]{64}$/);
    expect(verified.nonce).toBe(nonce);
  });

  it("rechaza un cuerpo modificado después de firmar", () => {
    expect(() =>
      verifySyncRequestSignature(
        signedRequest('{"mode":"INCREMENTAL"}'),
        '{"mode":"INCREMENTAL"}',
        {
          secret,
          nowMs: timestampMs,
        },
      ),
    ).toThrow(SyncAuthenticationError);
  });

  it("rechaza firmas fuera de la ventana de cinco minutos", () => {
    expect(() =>
      verifySyncRequestSignature(signedRequest(), rawBody, {
        secret,
        nowMs: timestampMs + 5 * 60 * 1_000 + 1,
      }),
    ).toThrow(/expiró/i);
  });

  it("rechaza solicitudes antiguas sin el hash de contenido firmado", () => {
    const request = signedRequest();
    request.headers.delete("x-sync-content-sha256");

    expect(() =>
      verifySyncRequestHeaders(request, {
        secret,
        nowMs: timestampMs,
      }),
    ).toThrow(/hash de contenido/i);
  });
});
