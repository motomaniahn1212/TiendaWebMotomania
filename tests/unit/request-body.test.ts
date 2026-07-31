// @vitest-environment node

import { describe, expect, it } from "vitest";
import { readLimitedJson, readLimitedJsonText } from "@/server/http/request-body";

describe("request body limits", () => {
  it("acepta JSON UTF-8 dentro del límite", async () => {
    const request = new Request("https://example.test/api", {
      method: "POST",
      headers: { "content-type": "application/json; charset=utf-8" },
      body: JSON.stringify({ mensaje: "válido" }),
    });

    await expect(readLimitedJson(request, 1_024)).resolves.toEqual({ mensaje: "válido" });
  });

  it("rechaza un tipo de contenido inesperado", async () => {
    const request = new Request("https://example.test/api", {
      method: "POST",
      headers: { "content-type": "text/plain" },
      body: "{}",
    });

    await expect(readLimitedJson(request, 1_024)).rejects.toMatchObject({
      code: "UNSUPPORTED_MEDIA_TYPE",
      status: 415,
    });
  });

  it("limita el stream aunque no exista Content-Length", async () => {
    const encoder = new TextEncoder();
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(encoder.encode('{"value":"'));
        controller.enqueue(encoder.encode("x".repeat(100)));
        controller.enqueue(encoder.encode('"}'));
        controller.close();
      },
    });
    const request = new Request("https://example.test/api", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
      // Node exige duplex al construir Requests con streams.
      duplex: "half",
    } as RequestInit & { duplex: "half" });

    await expect(readLimitedJsonText(request, 32)).rejects.toMatchObject({
      code: "REQUEST_TOO_LARGE",
      status: 413,
    });
  });

  it("preserva exactamente BOM, espacios y caracteres UTF-8 para firmas", async () => {
    const rawBody = '\uFEFF{\n  "mensaje": "válido" \n}';
    const request = new Request("https://example.test/api", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: rawBody,
    });

    await expect(readLimitedJsonText(request, 1_024)).resolves.toBe(rawBody);
  });

  it("cancela un stream que excede el tiempo total permitido", async () => {
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode("{"));
      },
      pull() {
        return new Promise<void>(() => undefined);
      },
    });
    const request = new Request("https://example.test/api", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
      duplex: "half",
    } as RequestInit & { duplex: "half" });

    await expect(readLimitedJsonText(request, 1_024, { timeoutMs: 10 })).rejects.toMatchObject({
      code: "REQUEST_TIMEOUT",
      status: 408,
    });
  });
});
