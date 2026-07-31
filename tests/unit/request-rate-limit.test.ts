import { describe, expect, it } from "vitest";
import {
  ConcurrencyGate,
  InMemoryRateLimiter,
  LayeredRateLimiter,
  trustedClientAddress,
} from "@/server/security/request-rate-limit";

describe("in-memory request rate limiter", () => {
  it("acota concurrencia y libera cada permiso una sola vez", () => {
    const gate = new ConcurrencyGate(1);
    const release = gate.tryAcquire();

    expect(release).toBeTypeOf("function");
    expect(gate.tryAcquire()).toBeNull();
    release?.();
    release?.();
    expect(gate.tryAcquire()).toBeTypeOf("function");
  });

  it("bloquea al superar el límite y abre una ventana nueva al vencer", () => {
    const limiter = new InMemoryRateLimiter({ limit: 2, windowMs: 1_000 });

    expect(limiter.consume("client", 10_000)).toMatchObject({
      allowed: true,
      remaining: 1,
    });
    expect(limiter.consume("client", 10_100)).toMatchObject({
      allowed: true,
      remaining: 0,
    });
    expect(limiter.consume("client", 10_200)).toMatchObject({
      allowed: false,
      remaining: 0,
    });
    expect(limiter.consume("client", 11_001)).toMatchObject({
      allowed: true,
      remaining: 1,
    });
  });

  it("mantiene clientes independientes", () => {
    const limiter = new InMemoryRateLimiter({ limit: 1, windowMs: 1_000 });

    expect(limiter.consume("a", 0).allowed).toBe(true);
    expect(limiter.consume("a", 1).allowed).toBe(false);
    expect(limiter.consume("b", 1).allowed).toBe(true);
  });

  it("impone un cortacircuitos global aunque roten los clientes", () => {
    const limiter = new LayeredRateLimiter({
      clientLimit: 2,
      globalLimit: 2,
      windowMs: 1_000,
    });

    expect(limiter.consume("a", 0).allowed).toBe(true);
    expect(limiter.consume("b", 1).allowed).toBe(true);
    expect(limiter.consume("c", 2)).toMatchObject({
      allowed: false,
      limit: 2,
      remaining: 0,
    });
  });

  it("no permite que un valor agregado por el cliente desplace la IP confiable", () => {
    const request = new Request("https://example.com", {
      headers: {
        "x-forwarded-for": "198.51.100.99, 203.0.113.10, 192.0.2.20",
        "x-real-ip": "198.51.100.50",
      },
    });

    expect(trustedClientAddress(request, "1")).toBe("192.0.2.20");
    expect(trustedClientAddress(request, "2")).toBe("203.0.113.10");
    expect(trustedClientAddress(request, "3")).toBe("198.51.100.99");
  });

  it("falla cerrado con saltos ausentes, inválidos o una dirección no IP", () => {
    const spoofed = new Request("https://example.com", {
      headers: { "x-forwarded-for": "attacker-controlled" },
    });

    expect(trustedClientAddress(spoofed, undefined)).toBe("unknown");
    expect(trustedClientAddress(spoofed, "0")).toBe("unknown");
    expect(trustedClientAddress(spoofed, "1")).toBe("unknown");
    expect(
      trustedClientAddress(
        new Request("https://example.com", {
          headers: { "x-forwarded-for": "203.0.113.10" },
        }),
        "2",
      ),
    ).toBe("unknown");
  });
});
