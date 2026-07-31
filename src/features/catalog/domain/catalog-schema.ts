import { z } from "zod";
import { MAX_PRODUCT_ID } from "./catalog-limits";

const SHA256_HEX = /^[a-f0-9]{64}$/;
const PUBLIC_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const LOCAL_PUBLIC_ASSET = /^\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_.-]+$/;

export const CATALOG_SCHEMA_VERSION = 1 as const;
export const CATALOG_BATCH_SIZE = 250 as const;
export const CATALOG_CACHE_TAG = "catalog" as const;

export const productStatusSchema = z.enum(["ACTIVE", "INACTIVE"]);
export const availabilitySchema = z.enum(["AVAILABLE", "LIMITED", "ON_REQUEST", "UNAVAILABLE"]);
export const variantTypeSchema = z.enum(["SIZE", "COLOR", "OTHER"]);
export const priceTierKindSchema = z.enum(["REGULAR", "DUO", "WHOLESALE"]);
export const imageFormatSchema = z.enum(["webp", "avif"]);
export const catalogSyncModeSchema = z.enum(["FULL", "INCREMENTAL"]);

export const publicCategorySchema = z
  .object({
    slug: z.string().trim().min(1).max(96).regex(PUBLIC_SLUG),
    name: z.string().trim().min(1).max(120),
  })
  .strict();

export const publicProductVariantSchema = z
  .object({
    code: z.string().trim().min(1).max(64),
    label: z.string().trim().min(1).max(96),
    type: variantTypeSchema,
    availability: availabilitySchema,
    position: z.number().int().min(0).max(1_000),
  })
  .strict();

export const publicPriceTierSchema = z
  .object({
    tier: priceTierKindSchema,
    minQuantity: z.number().int().positive().max(1_000_000),
    unitPriceCents: z.number().int().nonnegative().max(999_999_999),
  })
  .strict();

export const publicImageUrlSchema = z.union([
  z.string().max(2_048).regex(LOCAL_PUBLIC_ASSET),
  z
    .string()
    .url()
    .max(2_048)
    .refine((value) => new URL(value).protocol === "https:", {
      message: "Las imágenes remotas deben usar HTTPS.",
    }),
]);

export const publicProductImageSchema = z
  .object({
    url: publicImageUrlSchema,
    altText: z.string().trim().max(240),
    width: z.number().int().positive().max(16_384),
    height: z.number().int().positive().max(16_384),
    format: imageFormatSchema,
    position: z.number().int().min(0).max(1_000),
    contentHash: z.string().regex(SHA256_HEX),
  })
  .strict();

export const publicCatalogProductSchema = z
  .object({
    id: z.number().int().positive().max(MAX_PRODUCT_ID),
    sku: z.string().trim().min(1).max(64),
    slug: z.string().trim().min(1).max(160).regex(PUBLIC_SLUG),
    name: z.string().trim().min(1).max(240),
    description: z.string().trim().max(8_000),
    category: publicCategorySchema,
    status: productStatusSchema,
    availability: availabilitySchema,
    featured: z.boolean(),
    compareAtPriceCents: z.number().int().nonnegative().max(999_999_999).nullable(),
    badge: z.string().trim().min(1).max(48).nullable(),
    variants: z.array(publicProductVariantSchema).max(100),
    prices: z.array(publicPriceTierSchema).length(3),
    images: z.array(publicProductImageSchema).min(1).max(48),
    sourceUpdatedAt: z.string().datetime({ offset: true }),
  })
  .strict()
  .superRefine((product, context) => {
    const variantCodes = new Set<string>();
    for (const [index, variant] of product.variants.entries()) {
      const key = variant.code.toLocaleUpperCase("en-US");
      if (variantCodes.has(key)) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["variants", index, "code"],
          message: "El código de variante debe ser único dentro del producto.",
        });
      }
      variantCodes.add(key);
    }

    const expectedMinimums: Record<z.infer<typeof priceTierKindSchema>, number> = {
      REGULAR: 1,
      DUO: 2,
      WHOLESALE: 10,
    };
    const prices = new Map<
      z.infer<typeof priceTierKindSchema>,
      { minQuantity: number; unitPriceCents: number }
    >();

    for (const [index, price] of product.prices.entries()) {
      if (prices.has(price.tier)) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["prices", index, "tier"],
          message: "Cada nivel de precio debe aparecer exactamente una vez.",
        });
      }
      prices.set(price.tier, price);

      if (price.minQuantity !== expectedMinimums[price.tier]) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["prices", index, "minQuantity"],
          message: `El mínimo de ${price.tier} debe ser ${expectedMinimums[price.tier]}.`,
        });
      }
    }

    const regular = prices.get("REGULAR")?.unitPriceCents;
    const duo = prices.get("DUO")?.unitPriceCents;
    const wholesale = prices.get("WHOLESALE")?.unitPriceCents;

    if (
      regular !== undefined &&
      duo !== undefined &&
      wholesale !== undefined &&
      !(wholesale <= duo && duo <= regular)
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["prices"],
        message: "Los precios deben cumplir mayorista <= dúo <= regular por unidad.",
      });
    }

    if (
      product.compareAtPriceCents !== null &&
      regular !== undefined &&
      product.compareAtPriceCents < regular
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["compareAtPriceCents"],
        message: "El precio anterior no puede ser menor que el precio regular.",
      });
    }

    const imageKeys = new Set<string>();
    for (const [index, image] of product.images.entries()) {
      const key = `${image.contentHash}:${image.width}:${image.format}`;
      if (imageKeys.has(key)) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["images", index],
          message: "La variante de imagen está duplicada.",
        });
      }
      imageKeys.add(key);
    }
  });

export const catalogSyncStartSchema = z
  .object({
    schemaVersion: z.literal(CATALOG_SCHEMA_VERSION),
    requestId: z.string().uuid(),
    mode: catalogSyncModeSchema,
    expectedProductCount: z.number().int().min(0).max(100_000),
    expectedChecksum: z.string().regex(SHA256_HEX),
    sourceGeneratedAt: z.string().datetime({ offset: true }),
    allowLargeCatalogDrop: z.boolean().default(false),
    largeCatalogDropReason: z.string().trim().min(12).max(240).optional(),
  })
  .strict()
  .superRefine((request, context) => {
    if (request.mode === "FULL" && request.expectedProductCount === 0) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["expectedProductCount"],
        message: "Una sincronización completa no puede publicar un catálogo vacío.",
      });
    }
    if (request.allowLargeCatalogDrop && !request.largeCatalogDropReason) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["largeCatalogDropReason"],
        message: "Una reducción masiva autorizada necesita un motivo auditable.",
      });
    }
    if (!request.allowLargeCatalogDrop && request.largeCatalogDropReason) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["largeCatalogDropReason"],
        message: "No se admite un motivo sin activar la autorización explícita.",
      });
    }
    if (request.mode !== "FULL" && request.allowLargeCatalogDrop) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["allowLargeCatalogDrop"],
        message: "La autorización de reducción solo aplica a sincronizaciones completas.",
      });
    }
  });

export const catalogBatchSchema = z
  .object({
    batchNumber: z.number().int().min(0).max(100_000),
    batchChecksum: z.string().regex(SHA256_HEX),
    products: z.array(publicCatalogProductSchema).min(1).max(CATALOG_BATCH_SIZE),
  })
  .strict()
  .superRefine((batch, context) => {
    const productIds = new Set<number>();
    for (const [index, product] of batch.products.entries()) {
      if (productIds.has(product.id)) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["products", index, "id"],
          message: "Un lote no puede repetir el mismo ID de producto.",
        });
      }
      productIds.add(product.id);
    }
  });

export const catalogSyncCompleteSchema = z
  .object({
    totalProducts: z.number().int().min(0).max(100_000),
    totalBatches: z.number().int().min(0).max(100_000),
    checksum: z.string().regex(SHA256_HEX),
  })
  .strict();

const FORBIDDEN_FIELD_PARTS = new Set([
  "cost",
  "lastcost",
  "replacementcost",
  "costo",
  "ultimocosto",
  "costoreposicion",
  "supplier",
  "vendor",
  "proveedor",
  "margin",
  "margen",
  "password",
  "contrasena",
  "credential",
  "credencial",
  "secret",
]);

function normalizeFieldName(field: string): string {
  return field
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/([a-z])([A-Z])/g, "$1_$2")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .toLowerCase();
}

function isForbiddenField(field: string): boolean {
  const normalized = normalizeFieldName(field);
  const compact = normalized.replaceAll("_", "");
  return (
    FORBIDDEN_FIELD_PARTS.has(normalized) ||
    FORBIDDEN_FIELD_PARTS.has(compact) ||
    normalized.split("_").some((part) => FORBIDDEN_FIELD_PARTS.has(part))
  );
}

export function findForbiddenFieldPaths(
  value: unknown,
  currentPath: readonly (string | number)[] = [],
): string[] {
  if (Array.isArray(value)) {
    return value.flatMap((entry, index) => findForbiddenFieldPaths(entry, [...currentPath, index]));
  }

  if (value === null || typeof value !== "object") {
    return [];
  }

  return Object.entries(value as Record<string, unknown>).flatMap(([field, entry]) => {
    const path = [...currentPath, field];
    const ownPath = isForbiddenField(field) ? [path.join(".")] : [];
    return [...ownPath, ...findForbiddenFieldPaths(entry, path)];
  });
}

export class ForbiddenCatalogFieldError extends Error {
  readonly paths: readonly string[];

  constructor(paths: readonly string[]) {
    super(`El catálogo contiene campos prohibidos: ${paths.slice(0, 5).join(", ")}`);
    this.name = "ForbiddenCatalogFieldError";
    this.paths = paths;
  }
}

export function assertNoForbiddenCatalogFields(value: unknown): void {
  const paths = findForbiddenFieldPaths(value);
  if (paths.length > 0) {
    throw new ForbiddenCatalogFieldError(paths);
  }
}

export function parsePublicCatalogProduct(value: unknown): PublicCatalogProduct {
  assertNoForbiddenCatalogFields(value);
  return publicCatalogProductSchema.parse(value);
}

export function parseCatalogBatch(value: unknown): CatalogBatch {
  assertNoForbiddenCatalogFields(value);
  return catalogBatchSchema.parse(value);
}

export type ProductStatus = z.infer<typeof productStatusSchema>;
export type Availability = z.infer<typeof availabilitySchema>;
export type VariantType = z.infer<typeof variantTypeSchema>;
export type PriceTierKind = z.infer<typeof priceTierKindSchema>;
export type ImageFormat = z.infer<typeof imageFormatSchema>;
export type CatalogSyncMode = z.infer<typeof catalogSyncModeSchema>;
export type PublicCategory = z.infer<typeof publicCategorySchema>;
export type PublicProductVariant = z.infer<typeof publicProductVariantSchema>;
export type PublicPriceTier = z.infer<typeof publicPriceTierSchema>;
export type PublicProductImage = z.infer<typeof publicProductImageSchema>;
export type PublicCatalogProduct = z.infer<typeof publicCatalogProductSchema>;
export type CatalogSyncStart = z.infer<typeof catalogSyncStartSchema>;
export type CatalogBatch = z.infer<typeof catalogBatchSchema>;
export type CatalogSyncComplete = z.infer<typeof catalogSyncCompleteSchema>;
