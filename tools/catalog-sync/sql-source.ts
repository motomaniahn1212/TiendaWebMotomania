import mssql from "mssql";
import { z } from "zod";

import {
  assertNoForbiddenCatalogFields,
  availabilitySchema,
  productStatusSchema,
  publicPriceTierSchema,
  publicProductVariantSchema,
} from "../../src/features/catalog/domain/catalog-schema";
import type { CatalogSyncToolConfig } from "./config";
import {
  sourceCatalogProductSchema,
  sourceImageSchema,
  type SourceCatalogProduct,
} from "./source-schema";

const rawSqlRowSchema = z
  .object({
    ProductId: z.coerce.number().int().positive().max(2_147_483_647),
    Sku: z.string(),
    Slug: z.string(),
    ProductName: z.string(),
    Description: z.string().nullable(),
    CategorySlug: z.string(),
    CategoryName: z.string(),
    PublicStatus: productStatusSchema,
    Availability: availabilitySchema,
    IsFeatured: z.union([z.boolean(), z.literal(0), z.literal(1)]),
    CompareAtPriceCents: z.coerce.number().int().nonnegative().nullable(),
    Badge: z.string().nullable(),
    SourceUpdatedAt: z.coerce.date(),
    VariantsJson: z.string(),
    PricesJson: z.string(),
    ImagesJson: z.string(),
  })
  .strict();

function quotePublicView(publicView: string): string {
  return publicView
    .split(".")
    .map((identifier) => `[${identifier}]`)
    .join(".");
}

function parseJsonColumn<T>(value: string, schema: z.ZodType<T>, field: string): T {
  let parsed: unknown;
  try {
    parsed = JSON.parse(value) as unknown;
  } catch {
    throw new Error(`${field} no contiene JSON válido.`);
  }
  assertNoForbiddenCatalogFields(parsed);
  return schema.parse(parsed);
}

function mapSqlRow(value: unknown): SourceCatalogProduct {
  assertNoForbiddenCatalogFields(value);
  const row = rawSqlRowSchema.parse(value);
  return sourceCatalogProductSchema.parse({
    id: row.ProductId,
    sku: row.Sku,
    slug: row.Slug,
    name: row.ProductName,
    description: row.Description ?? "",
    category: {
      slug: row.CategorySlug,
      name: row.CategoryName,
    },
    status: row.PublicStatus,
    availability: row.Availability,
    featured: Boolean(row.IsFeatured),
    compareAtPriceCents: row.CompareAtPriceCents,
    badge: row.Badge,
    variants: parseJsonColumn(
      row.VariantsJson,
      z.array(publicProductVariantSchema).max(100),
      "VariantsJson",
    ),
    prices: parseJsonColumn(row.PricesJson, z.array(publicPriceTierSchema).length(3), "PricesJson"),
    images: parseJsonColumn(row.ImagesJson, z.array(sourceImageSchema).min(1).max(8), "ImagesJson"),
    sourceUpdatedAt: row.SourceUpdatedAt.toISOString(),
  });
}

export interface SqlCatalogWindow {
  products: SourceCatalogProduct[];
  sourceUpperBound: Date;
}

export async function readCatalogFromSqlServer(options: {
  config: CatalogSyncToolConfig["sql"];
  since?: Date;
}): Promise<SqlCatalogWindow> {
  const pool = new mssql.ConnectionPool({
    server: options.config.server,
    port: options.config.port,
    database: options.config.database,
    user: options.config.user,
    password: options.config.password,
    pool: {
      min: 0,
      max: 2,
      idleTimeoutMillis: 30_000,
    },
    connectionTimeout: 15_000,
    requestTimeout: 120_000,
    options: {
      encrypt: true,
      trustServerCertificate: false,
      enableArithAbort: true,
      readOnlyIntent: true,
    },
  });

  try {
    await pool.connect();
    const upperBoundResult = await pool
      .request()
      .query("SELECT SYSUTCDATETIME() AS [SourceUpperBound];");
    const sourceUpperBound = z.coerce
      .date()
      .parse(
        (upperBoundResult.recordset[0] as { SourceUpperBound?: unknown } | undefined)
          ?.SourceUpperBound,
      );

    const request = pool.request();
    request.input("Since", mssql.DateTime2, options.since ?? null);
    request.input("SourceUpperBound", mssql.DateTime2, sourceUpperBound);
    const view = quotePublicView(options.config.publicView);
    const result = await request.query(`
      SELECT
        [ProductId],
        [Sku],
        [Slug],
        [ProductName],
        [Description],
        [CategorySlug],
        [CategoryName],
        [PublicStatus],
        [Availability],
        [IsFeatured],
        [CompareAtPriceCents],
        [Badge],
        [SourceUpdatedAt],
        [VariantsJson],
        [PricesJson],
        [ImagesJson]
      FROM ${view}
      WHERE (@Since IS NULL OR [SourceUpdatedAt] > @Since)
        AND [SourceUpdatedAt] <= @SourceUpperBound
      ORDER BY [ProductId] ASC;
    `);

    const products = result.recordset.map(mapSqlRow);
    const productIds = new Set<number>();
    const skus = new Set<string>();
    const slugs = new Set<string>();
    for (const product of products) {
      const normalizedSku = product.sku.toLocaleUpperCase("en-US");
      if (productIds.has(product.id) || skus.has(normalizedSku) || slugs.has(product.slug)) {
        throw new Error(
          `La vista pública contiene ID, SKU o slug duplicado (producto ${product.id}).`,
        );
      }
      productIds.add(product.id);
      skus.add(normalizedSku);
      slugs.add(product.slug);
    }
    return {
      products,
      sourceUpperBound,
    };
  } finally {
    await pool.close();
  }
}
