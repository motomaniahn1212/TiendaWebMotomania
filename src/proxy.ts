import { NextRequest, NextResponse } from "next/server";

import {
  LayeredRateLimiter,
  rateLimitHeaders,
  requestClientKey,
} from "@/server/security/request-rate-limit";

const catalogPageRateLimiter = new LayeredRateLimiter({
  clientLimit: 120,
  globalLimit: 3_000,
  windowMs: 10 * 60 * 1_000,
});

export function proxy(request: NextRequest): NextResponse {
  const decision = catalogPageRateLimiter.consume(requestClientKey(request, "catalog-page-render"));
  if (decision.allowed) return NextResponse.next();

  return new NextResponse("Demasiadas consultas al catálogo. Intentá de nuevo en unos minutos.", {
    status: 429,
    headers: {
      "Cache-Control": "no-store",
      "Content-Type": "text/plain; charset=utf-8",
      "Retry-After": String(Math.max(1, Math.ceil((decision.resetAt - Date.now()) / 1_000))),
      ...rateLimitHeaders(decision),
    },
  });
}

export const config = {
  matcher: ["/productos"],
};
