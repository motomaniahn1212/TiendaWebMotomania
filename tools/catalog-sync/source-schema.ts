import { z } from "zod";

import {
  availabilitySchema,
  priceTierKindSchema,
  productStatusSchema,
  publicPriceTierSchema,
  publicProductVariantSchema,
} from "../../src/features/catalog/domain/catalog-schema";

const publicSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const sourceImageSchema = z
  .object({
    sourcePath: z
      .string()
      .trim()
      .min(1)
      .max(1_024)
      .refine((value) => !value.includes("\0"), "Ruta de imagen inválida."),
    altText: z.string().trim().max(240),
    position: z.number().int().min(0).max(1_000),
  })
  .strict();

export const sourceCatalogProductSchema = z
  .object({
    id: z.number().int().positive().max(2_147_483_647),
    sku: z.string().trim().min(1).max(64),
    slug: z.string().trim().min(1).max(160).regex(publicSlug),
    name: z.string().trim().min(1).max(240),
    description: z.string().trim().max(8_000),
    category: z
      .object({
        slug: z.string().trim().min(1).max(96).regex(publicSlug),
        name: z.string().trim().min(1).max(120),
      })
      .strict(),
    status: productStatusSchema,
    availability: availabilitySchema,
    featured: z.boolean(),
    compareAtPriceCents: z.number().int().nonnegative().nullable(),
    badge: z.string().trim().min(1).max(48).nullable(),
    variants: z.array(publicProductVariantSchema).max(100),
    prices: z.array(publicPriceTierSchema).length(3),
    images: z.array(sourceImageSchema).min(1).max(8),
    sourceUpdatedAt: z.string().datetime({ offset: true }),
  })
  .strict()
  .superRefine((product, context) => {
    const tiers = new Set(product.prices.map((price) => price.tier));
    for (const tier of priceTierKindSchema.options) {
      if (!tiers.has(tier)) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["prices"],
          message: `Falta el nivel de precio ${tier}.`,
        });
      }
    }
  });

export type SourceImage = z.infer<typeof sourceImageSchema>;
export type SourceCatalogProduct = z.infer<typeof sourceCatalogProductSchema>;
