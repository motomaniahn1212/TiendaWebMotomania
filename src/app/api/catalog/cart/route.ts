import { NextResponse } from "next/server";
import { z } from "zod";
import { cartLineKey, cartLineSchema } from "@/features/cart/cart-schema";
import type { ResolvedCart, ResolvedCartItem } from "@/features/cart/cart-api";
import { priceForQuantity } from "@/features/catalog/domain/pricing";
import { createCatalogRepository } from "@/server/repositories/catalog-repository";
import { demoProducts } from "@/data/demo-products";
import { readLimitedJson, RequestBodyError } from "@/server/http/request-body";
import { smallestCatalogImage } from "@/features/catalog/domain/images";
import { assessCartLines } from "@/features/cart/cart-validation";
import {
  ConcurrencyGate,
  LayeredRateLimiter,
  rateLimitHeaders,
  type RateLimitDecision,
  requestClientKey,
} from "@/server/security/request-rate-limit";

export const runtime = "nodejs";

const requestSchema = z
  .object({
    lines: z.array(cartLineSchema).max(100),
  })
  .strict();
const MAX_CART_BODY_BYTES = 32 * 1_024;
const CART_BODY_TIMEOUT_MS = 15_000;
const cartRateLimiter = new LayeredRateLimiter({
  clientLimit: 60,
  globalLimit: 1_500,
  windowMs: 10 * 60 * 1_000,
});
const cartConcurrencyGate = new ConcurrencyGate(64);

export async function POST(request: Request) {
  const rateLimit = cartRateLimiter.consume(requestClientKey(request, "cart-resolution"));
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: "Demasiadas actualizaciones del carrito. Esperá un momento." },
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

  const releaseConcurrency = cartConcurrencyGate.tryAcquire();
  if (!releaseConcurrency) {
    return NextResponse.json(
      { error: "El carrito está atendiendo demasiadas solicitudes. Intentá de nuevo." },
      {
        status: 503,
        headers: {
          "Cache-Control": "no-store",
          "Retry-After": "1",
        },
      },
    );
  }

  try {
    return await resolveCartRequest(request, rateLimit);
  } finally {
    releaseConcurrency();
  }
}

async function resolveCartRequest(request: Request, rateLimit: RateLimitDecision) {
  let body: unknown;
  try {
    body = await readLimitedJson(request, MAX_CART_BODY_BYTES, {
      timeoutMs: CART_BODY_TIMEOUT_MS,
    });
  } catch (error) {
    if (error instanceof RequestBodyError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status, headers: { "Cache-Control": "no-store" } },
      );
    }
    return NextResponse.json(
      { error: "El carrito enviado no es válido." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "El carrito enviado no es válido." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const repository = createCatalogRepository({ demoProducts });
  const productIds = [...new Set(parsed.data.lines.map((line) => line.productId))];
  const currentProducts = await repository.findByIds(productIds);
  const assessedLines = assessCartLines(parsed.data.lines, currentProducts);
  const suggestedProducts = await repository.list({ page: 1, pageSize: 8, featured: true });
  const items: ResolvedCartItem[] = assessedLines.map((assessment) => {
    const { line, product, selectedVariant, valid, validProductQuantity } = assessment;
    if (!product) {
      return {
        key: cartLineKey(line),
        productId: line.productId,
        slug: "",
        sku: "",
        name: "Producto no disponible",
        imageUrl: null,
        imageAlt: "",
        variantCode: line.variant || null,
        variantLabel: line.variant || null,
        quantity: line.quantity,
        tier: null,
        unitPriceCents: 0,
        subtotalCents: 0,
        availability: "UNAVAILABLE",
        valid: false,
        issue: "Este producto ya no está publicado.",
      };
    }

    const requiresVariant = product.variants.length > 0;
    const price = priceForQuantity(product, validProductQuantity);
    const unitPriceCents = price?.unitPriceCents || 0;
    const primaryImage = smallestCatalogImage(product.images);

    return {
      key: cartLineKey(line),
      productId: product.id,
      slug: product.slug,
      sku: product.sku,
      name: product.name,
      imageUrl: primaryImage?.url || null,
      imageAlt: primaryImage?.altText || product.name,
      variantCode: selectedVariant?.code || line.variant || null,
      variantLabel: selectedVariant?.label || line.variant || null,
      quantity: line.quantity,
      tier: valid ? (price?.tier ?? null) : null,
      unitPriceCents: valid ? unitPriceCents : 0,
      subtotalCents: valid ? unitPriceCents * line.quantity : 0,
      availability: selectedVariant?.availability || product.availability,
      valid,
      issue: valid
        ? null
        : product.availability === "UNAVAILABLE"
          ? "Este producto ya no está disponible."
          : requiresVariant
            ? "La opción elegida ya no está disponible."
            : "El producto no admite la opción enviada.",
    };
  });

  const resolved: ResolvedCart = {
    items,
    totalCents: items.reduce((total, item) => total + item.subtotalCents, 0),
    totalItems: items.reduce((total, item) => total + item.quantity, 0),
    pricedAt: new Date().toISOString(),
    recommendations: suggestedProducts.items
      .filter((product) => !productIds.includes(product.id))
      .slice(0, 3)
      .map((product) => {
        const image = smallestCatalogImage(product.images);
        return {
          productId: product.id,
          slug: product.slug,
          name: product.name,
          priceCents: product.prices[0]?.unitPriceCents ?? 0,
          imageUrl: image?.url ?? null,
          imageAlt: image?.altText ?? product.name,
        };
      }),
  };

  return NextResponse.json(resolved, {
    headers: { "Cache-Control": "no-store", ...rateLimitHeaders(rateLimit) },
  });
}
