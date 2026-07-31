import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createCatalogRepository } from "@/server/repositories/catalog-repository";
import { demoProducts } from "@/data/demo-products";
import {
  LayeredRateLimiter,
  rateLimitHeaders,
  requestClientKey,
} from "@/server/security/request-rate-limit";

export const runtime = "nodejs";

const querySchema = z.object({
  q: z.string().trim().max(160).default(""),
  category: z.string().trim().max(96).default(""),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(24).max(48).default(24),
});
const catalogRateLimiter = new LayeredRateLimiter({
  clientLimit: 120,
  globalLimit: 3_000,
  windowMs: 10 * 60 * 1_000,
});

export async function GET(request: NextRequest) {
  const rateLimit = catalogRateLimiter.consume(requestClientKey(request, "catalog-search"));
  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        error: {
          code: "RATE_LIMITED",
          message: "Demasiadas búsquedas. Esperá un momento e intentá de nuevo.",
        },
      },
      {
        status: 429,
        headers: {
          "Cache-Control": "no-store",
          "Retry-After": String(Math.max(1, Math.ceil((rateLimit.resetAt - Date.now()) / 1_000))),
          ...rateLimitHeaders(rateLimit),
        },
      },
    );
  }

  const parsed = querySchema.safeParse({
    q: request.nextUrl.searchParams.get("q") || undefined,
    category: request.nextUrl.searchParams.get("category") || undefined,
    page: request.nextUrl.searchParams.get("page") || undefined,
    pageSize: request.nextUrl.searchParams.get("pageSize") || undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Los filtros del catálogo no son válidos." },
      { status: 400 },
    );
  }

  const repository = createCatalogRepository({ demoProducts });
  const result = await repository.list({
    page: parsed.data.page,
    pageSize: parsed.data.pageSize,
    search: parsed.data.q || undefined,
    categorySlug: parsed.data.category || undefined,
  });

  return NextResponse.json(result, {
    headers: {
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
    },
  });
}
