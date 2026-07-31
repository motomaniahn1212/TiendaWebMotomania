import "server-only";

import { createHmac, randomBytes } from "node:crypto";
import { isIP } from "node:net";

export type RateLimitDecision = {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
};

type RateLimitEntry = {
  count: number;
  resetAt: number;
};

type RateLimiterOptions = {
  limit: number;
  windowMs: number;
  maxEntries?: number;
};

type LayeredRateLimiterOptions = {
  clientLimit: number;
  globalLimit: number;
  windowMs: number;
  maxClientEntries?: number;
};

export class ConcurrencyGate {
  private active = 0;

  constructor(private readonly maximum: number) {
    if (!Number.isInteger(maximum) || maximum < 1) {
      throw new Error("El máximo de concurrencia debe ser un entero positivo.");
    }
  }

  tryAcquire(): (() => void) | null {
    if (this.active >= this.maximum) return null;
    this.active += 1;

    let released = false;
    return () => {
      if (released) return;
      released = true;
      this.active = Math.max(0, this.active - 1);
    };
  }
}

const processSalt = randomBytes(32).toString("hex");
const GLOBAL_RATE_LIMIT_KEY = "all-clients";

export class InMemoryRateLimiter {
  private readonly entries = new Map<string, RateLimitEntry>();
  private readonly limit: number;
  private readonly windowMs: number;
  private readonly maxEntries: number;

  constructor(options: RateLimiterOptions) {
    this.limit = options.limit;
    this.windowMs = options.windowMs;
    this.maxEntries = options.maxEntries ?? 20_000;
  }

  consume(key: string, now = Date.now()): RateLimitDecision {
    this.removeExpired(now);
    const current = this.entries.get(key);

    if (!current || current.resetAt <= now) {
      this.makeRoom();
      const fresh = { count: 1, resetAt: now + this.windowMs };
      this.entries.set(key, fresh);
      return {
        allowed: true,
        limit: this.limit,
        remaining: this.limit - 1,
        resetAt: fresh.resetAt,
      };
    }

    current.count += 1;
    return {
      allowed: current.count <= this.limit,
      limit: this.limit,
      remaining: Math.max(0, this.limit - current.count),
      resetAt: current.resetAt,
    };
  }

  private removeExpired(now: number): void {
    if (this.entries.size < this.maxEntries) return;
    for (const [key, entry] of this.entries) {
      if (entry.resetAt <= now) this.entries.delete(key);
    }
  }

  private makeRoom(): void {
    while (this.entries.size >= this.maxEntries) {
      const oldestKey = this.entries.keys().next().value as string | undefined;
      if (!oldestKey) break;
      this.entries.delete(oldestKey);
    }
  }
}

/**
 * Applies both a per-client quota and a process-wide circuit breaker.
 *
 * The global quota is independent from the forwarded address, so it still
 * caps work if an attacker rotates or spoofs client identifiers. This is a
 * single-instance safeguard, not a replacement for the hosting proxy/WAF.
 */
export class LayeredRateLimiter {
  private readonly clientLimiter: InMemoryRateLimiter;
  private readonly globalLimiter: InMemoryRateLimiter;

  constructor(options: LayeredRateLimiterOptions) {
    this.clientLimiter = new InMemoryRateLimiter({
      limit: options.clientLimit,
      windowMs: options.windowMs,
      maxEntries: options.maxClientEntries,
    });
    this.globalLimiter = new InMemoryRateLimiter({
      limit: options.globalLimit,
      windowMs: options.windowMs,
      maxEntries: 1,
    });
  }

  consume(clientKey: string, now = Date.now()): RateLimitDecision {
    const clientDecision = this.clientLimiter.consume(clientKey, now);
    if (!clientDecision.allowed) return clientDecision;

    const globalDecision = this.globalLimiter.consume(GLOBAL_RATE_LIMIT_KEY, now);
    if (!globalDecision.allowed) return globalDecision;

    return clientDecision;
  }
}

function parseTrustedProxyHops(value: string | undefined): number {
  if (!value || !/^[1-9]\d*$/.test(value)) return 0;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed <= 5 ? parsed : 0;
}

/**
 * Reads the address inserted by a verified chain of reverse proxies.
 *
 * Counting from the right prevents a client-provided value prepended to the
 * chain from becoming the selected address. Production startup requires this
 * hop count to be configured, and staging must verify that Hostinger appends
 * or overwrites X-Forwarded-For.
 */
export function trustedClientAddress(
  request: Request,
  trustedProxyHopsValue = process.env.TRUSTED_PROXY_HOPS,
): string {
  const trustedProxyHops = parseTrustedProxyHops(trustedProxyHopsValue);
  if (trustedProxyHops === 0) return "unknown";

  const chain = request.headers
    .get("x-forwarded-for")
    ?.split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  if (!chain || chain.length < trustedProxyHops) return "unknown";

  const candidate = chain[chain.length - trustedProxyHops];
  return candidate && isIP(candidate) !== 0 ? candidate.toLowerCase() : "unknown";
}

export function requestClientKey(request: Request, scope: string): string {
  const address = trustedClientAddress(request);
  const salt =
    process.env.RATE_LIMIT_SALT?.trim() ||
    process.env.ASSISTANT_SAFETY_SALT?.trim() ||
    (process.env.NODE_ENV === "production" ? processSalt : "motomania-rate-limit-v1");

  return createHmac("sha256", salt).update(`${scope}\n${address}`).digest("hex");
}

export function rateLimitHeaders(decision: RateLimitDecision): Record<string, string> {
  return {
    "RateLimit-Limit": String(decision.limit),
    "RateLimit-Remaining": String(decision.remaining),
    "RateLimit-Reset": String(Math.max(0, Math.ceil((decision.resetAt - Date.now()) / 1_000))),
  };
}
