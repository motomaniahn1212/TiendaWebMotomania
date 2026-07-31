import type {
  CatalogBatch,
  CatalogSyncComplete,
  CatalogSyncStart,
  PublicCatalogProduct,
} from "../../features/catalog/domain/catalog-schema";
import { parsePublicCatalogProduct } from "../../features/catalog/domain/catalog-schema";
import { Prisma, type PrismaClient } from "../../generated/prisma/client";
import { getPrismaClient } from "../database/client";
import type { VerifiedSyncRequest } from "../security/sync-signature";
import { calculateProductsChecksum, canonicalStringify, sha256Hex } from "./checksum";
import { CatalogSyncError, isUniqueConstraintError } from "./sync-error";
import {
  assertFullCatalogSizeIsSafe,
  fullCatalogSizeGuardFromEnvironment,
} from "./catalog-size-guard";
import { assertProductIdentitiesStable, type StoredProductIdentity } from "./catalog-identity";

export const CATALOG_SYNC_SESSION_TTL_MS = 2 * 60 * 60 * 1_000;
const NONCE_RETENTION_MS = 10 * 60 * 1_000;
const NONCE_RATE_WINDOW_MS = 60 * 1_000;
const MAX_SIGNED_REQUESTS_PER_WINDOW = 120;
const FAILED_STAGING_RETENTION_MS = 7 * 24 * 60 * 60 * 1_000;
const DATABASE_WRITE_CHUNK = 1_000;
const CATALOG_SYNC_LOCK_ID = 1;

type SyncDatabaseClient = PrismaClient | Prisma.TransactionClient;

export interface CatalogSyncProgress {
  sessionId: string;
  status: "RECEIVING" | "PUBLISHING" | "COMPLETED";
  receivedProducts: number;
  receivedBatches: number;
  expectedProducts: number;
  expiresAt: string;
}

function chunksOf<T>(items: readonly T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let start = 0; start < items.length; start += size) {
    chunks.push(items.slice(start, start + size));
  }
  return chunks;
}

function assertRunCanReceive(run: { status: string; expiresAt: Date }): void {
  if (run.status !== "RECEIVING") {
    throw new CatalogSyncError("SYNC_SESSION_NOT_RECEIVING", "La sesión ya no acepta lotes.", {
      status: 409,
    });
  }
  if (run.expiresAt.getTime() <= Date.now()) {
    throw new CatalogSyncError("SYNC_SESSION_EXPIRED", "La sesión de sincronización expiró.", {
      status: 410,
    });
  }
}

export async function consumeSyncRequestNonce(
  verifiedRequest: VerifiedSyncRequest,
  client: PrismaClient = getPrismaClient(),
): Promise<void> {
  const now = new Date();
  try {
    await client.$transaction(
      async (transaction) => {
        await transaction.syncRequestNonce.deleteMany({
          where: {
            expiresAt: { lt: now },
          },
        });
        const recentRequests = await transaction.syncRequestNonce.count({
          where: {
            usedAt: {
              gte: new Date(now.getTime() - NONCE_RATE_WINDOW_MS),
            },
          },
        });
        if (recentRequests >= MAX_SIGNED_REQUESTS_PER_WINDOW) {
          throw new CatalogSyncError(
            "SYNC_RATE_LIMITED",
            "La API recibió demasiadas solicitudes de sincronización.",
            { status: 429 },
          );
        }
        await transaction.syncRequestNonce.create({
          data: {
            nonce: verifiedRequest.nonce,
            requestPath: verifiedRequest.pathname.slice(0, 255),
            usedAt: now,
            expiresAt: new Date(now.getTime() + NONCE_RETENTION_MS),
          },
        });
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        maxWait: 5_000,
        timeout: 10_000,
      },
    );
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new CatalogSyncError(
        "SYNC_NONCE_REPLAYED",
        "La solicitud de sincronización ya fue utilizada.",
        { status: 409 },
      );
    }
    throw error;
  }
}

async function expireAbandonedRuns(client: SyncDatabaseClient, now: Date): Promise<void> {
  await client.catalogSyncRun.updateMany({
    where: {
      status: { in: ["RECEIVING", "PUBLISHING"] },
      expiresAt: { lte: now },
    },
    data: {
      status: "EXPIRED",
      errorCode: "SYNC_SESSION_EXPIRED",
      errorMessage: "La sesión expiró antes de completar la publicación.",
    },
  });
  const lock = await client.catalogSyncLock.findUnique({
    where: { id: CATALOG_SYNC_LOCK_ID },
    include: {
      activeSyncRun: {
        select: {
          status: true,
        },
      },
    },
  });
  if (
    lock?.activeSyncRunId &&
    (!lock.activeSyncRun ||
      lock.activeSyncRun.status === "COMPLETED" ||
      lock.activeSyncRun.status === "FAILED" ||
      lock.activeSyncRun.status === "EXPIRED")
  ) {
    await client.catalogSyncLock.updateMany({
      where: {
        id: CATALOG_SYNC_LOCK_ID,
        activeSyncRunId: lock.activeSyncRunId,
      },
      data: {
        activeSyncRunId: null,
        acquiredAt: null,
      },
    });
  }

  const stagingCutoff = new Date(now.getTime() - FAILED_STAGING_RETENTION_MS);
  const abandonedRuns: Prisma.CatalogSyncRunWhereInput = {
    status: { in: ["FAILED", "EXPIRED"] },
    updatedAt: { lt: stagingCutoff },
  };
  await client.catalogImportProduct.deleteMany({
    where: {
      syncRun: abandonedRuns,
    },
  });
  await client.catalogImportBatch.deleteMany({
    where: {
      syncRun: abandonedRuns,
    },
  });
}

export async function startCatalogSync(
  input: CatalogSyncStart,
  client: PrismaClient = getPrismaClient(),
): Promise<CatalogSyncProgress> {
  const now = new Date();
  const sourceGeneratedAt = new Date(input.sourceGeneratedAt);

  return client.$transaction(
    async (transaction) => {
      await expireAbandonedRuns(transaction, now);
      const lock = await transaction.catalogSyncLock.upsert({
        where: { id: CATALOG_SYNC_LOCK_ID },
        create: { id: CATALOG_SYNC_LOCK_ID },
        update: {},
      });

      const previousRequest = await transaction.catalogSyncRun.findUnique({
        where: { clientRequestId: input.requestId },
      });
      if (previousRequest) {
        if (
          previousRequest.mode !== input.mode ||
          previousRequest.schemaVersion !== input.schemaVersion ||
          previousRequest.expectedProductCount !== input.expectedProductCount ||
          previousRequest.expectedChecksum !== input.expectedChecksum ||
          previousRequest.sourceGeneratedAt.getTime() !== sourceGeneratedAt.getTime() ||
          previousRequest.allowLargeCatalogDrop !== input.allowLargeCatalogDrop ||
          previousRequest.largeCatalogDropReason !== (input.largeCatalogDropReason ?? null)
        ) {
          throw new CatalogSyncError(
            "SYNC_REQUEST_ID_CONFLICT",
            "El requestId ya se utilizó con otra declaración.",
            { status: 409 },
          );
        }
        if (previousRequest.status === "FAILED" || previousRequest.status === "EXPIRED") {
          throw new CatalogSyncError(
            "SYNC_REQUEST_TERMINAL",
            "El requestId pertenece a una sesión terminada sin publicación.",
            { status: 409 },
          );
        }

        if (previousRequest.status === "RECEIVING" || previousRequest.status === "PUBLISHING") {
          if (lock.activeSyncRunId && lock.activeSyncRunId !== previousRequest.id) {
            throw new CatalogSyncError(
              "SYNC_LOCK_CONFLICT",
              "La sesión activa no coincide con el mutex de sincronización.",
              { status: 409 },
            );
          }
          if (!lock.activeSyncRunId) {
            const repaired = await transaction.catalogSyncLock.updateMany({
              where: {
                id: CATALOG_SYNC_LOCK_ID,
                activeSyncRunId: null,
              },
              data: {
                activeSyncRunId: previousRequest.id,
                acquiredAt: now,
              },
            });
            if (repaired.count !== 1) {
              throw new CatalogSyncError(
                "SYNC_LOCK_CONFLICT",
                "No fue posible recuperar el mutex de sincronización.",
                { status: 409 },
              );
            }
          }
        }

        return {
          sessionId: previousRequest.id,
          status: previousRequest.status,
          receivedProducts: previousRequest.receivedProductCount,
          receivedBatches: previousRequest.receivedBatchCount,
          expectedProducts: previousRequest.expectedProductCount,
          expiresAt: previousRequest.expiresAt.toISOString(),
        };
      }

      if (lock.activeSyncRunId) {
        throw new CatalogSyncError(
          "SYNC_ALREADY_RUNNING",
          "Ya existe una sincronización de catálogo en curso.",
          { status: 409 },
        );
      }

      const untrackedActiveRun = await transaction.catalogSyncRun.findFirst({
        where: {
          status: { in: ["RECEIVING", "PUBLISHING"] },
          expiresAt: { gt: now },
        },
        select: { id: true },
      });
      if (untrackedActiveRun) {
        throw new CatalogSyncError(
          "SYNC_ALREADY_RUNNING",
          "Ya existe una sincronización de catálogo en curso.",
          { status: 409 },
        );
      }

      const latestCompleted = await transaction.catalogSyncRun.findFirst({
        where: { status: "COMPLETED" },
        orderBy: [{ sourceGeneratedAt: "desc" }, { completedAt: "desc" }],
        select: {
          sourceGeneratedAt: true,
        },
      });
      if (latestCompleted && sourceGeneratedAt < latestCompleted.sourceGeneratedAt) {
        throw new CatalogSyncError(
          "SYNC_SNAPSHOT_STALE",
          "El snapshot es anterior a la última sincronización publicada.",
          { status: 409, terminal: true },
        );
      }

      const run = await transaction.catalogSyncRun.create({
        data: {
          clientRequestId: input.requestId,
          mode: input.mode,
          schemaVersion: input.schemaVersion,
          expectedProductCount: input.expectedProductCount,
          expectedChecksum: input.expectedChecksum,
          sourceGeneratedAt,
          allowLargeCatalogDrop: input.allowLargeCatalogDrop,
          largeCatalogDropReason: input.largeCatalogDropReason,
          expiresAt: new Date(now.getTime() + CATALOG_SYNC_SESSION_TTL_MS),
        },
      });
      const acquired = await transaction.catalogSyncLock.updateMany({
        where: {
          id: CATALOG_SYNC_LOCK_ID,
          activeSyncRunId: null,
        },
        data: {
          activeSyncRunId: run.id,
          acquiredAt: now,
        },
      });
      if (acquired.count !== 1) {
        throw new CatalogSyncError(
          "SYNC_ALREADY_RUNNING",
          "Otra sincronización adquirió el mutex antes que esta solicitud.",
          { status: 409 },
        );
      }

      return {
        sessionId: run.id,
        status: "RECEIVING" as const,
        receivedProducts: 0,
        receivedBatches: 0,
        expectedProducts: run.expectedProductCount,
        expiresAt: run.expiresAt.toISOString(),
      };
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      maxWait: 10_000,
      timeout: 30_000,
    },
  );
}

export async function receiveCatalogBatch(
  sessionId: string,
  batch: CatalogBatch,
  client: PrismaClient = getPrismaClient(),
): Promise<CatalogSyncProgress & { duplicate: boolean }> {
  const calculatedBatchChecksum = calculateProductsChecksum(batch.products);
  if (calculatedBatchChecksum !== batch.batchChecksum) {
    throw new CatalogSyncError(
      "SYNC_BATCH_CHECKSUM_MISMATCH",
      "El checksum del lote no coincide con su contenido.",
      { status: 422 },
    );
  }

  return client.$transaction(
    async (transaction) => {
      const run = await transaction.catalogSyncRun.findUnique({
        where: { id: sessionId },
      });
      if (!run) {
        throw new CatalogSyncError(
          "SYNC_SESSION_NOT_FOUND",
          "La sesión de sincronización no existe.",
          { status: 404 },
        );
      }
      assertRunCanReceive(run);

      const existingBatch = await transaction.catalogImportBatch.findUnique({
        where: {
          syncRunId_batchNumber: {
            syncRunId: sessionId,
            batchNumber: batch.batchNumber,
          },
        },
      });
      if (existingBatch) {
        if (
          existingBatch.checksum !== batch.batchChecksum ||
          existingBatch.itemCount !== batch.products.length
        ) {
          throw new CatalogSyncError(
            "SYNC_BATCH_CONFLICT",
            "El número de lote ya existe con contenido diferente.",
            { status: 409 },
          );
        }
        return {
          sessionId,
          status: "RECEIVING" as const,
          receivedProducts: run.receivedProductCount,
          receivedBatches: run.receivedBatchCount,
          expectedProducts: run.expectedProductCount,
          expiresAt: run.expiresAt.toISOString(),
          duplicate: true,
        };
      }

      const productIds = batch.products.map((product) => product.id);
      const repeatedProducts = await transaction.catalogImportProduct.findMany({
        where: {
          syncRunId: sessionId,
          sourceId: { in: productIds },
        },
        select: {
          sourceId: true,
        },
      });
      if (repeatedProducts.length > 0) {
        const repeatedProductId = repeatedProducts[0]?.sourceId;
        throw new CatalogSyncError(
          "SYNC_PRODUCT_REPEATED",
          `El producto ${repeatedProductId ?? "desconocido"} ya llegó en otro lote.`,
          { status: 409 },
        );
      }

      if (run.receivedProductCount + batch.products.length > run.expectedProductCount) {
        throw new CatalogSyncError(
          "SYNC_PRODUCT_COUNT_EXCEEDED",
          "Los lotes exceden la cantidad de productos declarada.",
          { status: 422 },
        );
      }

      await transaction.catalogImportBatch.create({
        data: {
          syncRunId: sessionId,
          batchNumber: batch.batchNumber,
          checksum: batch.batchChecksum,
          itemCount: batch.products.length,
        },
      });
      await transaction.catalogImportProduct.createMany({
        data: batch.products.map((product) => ({
          syncRunId: sessionId,
          sourceId: product.id,
          batchNumber: batch.batchNumber,
          sku: product.sku,
          slug: product.slug,
          payload: JSON.parse(canonicalStringify(product)) as Prisma.InputJsonValue,
          payloadChecksum: sha256Hex(canonicalStringify(product)),
        })),
      });

      const update = await transaction.catalogSyncRun.updateMany({
        where: {
          id: sessionId,
          status: "RECEIVING",
        },
        data: {
          receivedProductCount: {
            increment: batch.products.length,
          },
          receivedBatchCount: {
            increment: 1,
          },
        },
      });
      if (update.count !== 1) {
        throw new CatalogSyncError(
          "SYNC_SESSION_NOT_RECEIVING",
          "La sesión dejó de aceptar lotes.",
          { status: 409 },
        );
      }

      return {
        sessionId,
        status: "RECEIVING" as const,
        receivedProducts: run.receivedProductCount + batch.products.length,
        receivedBatches: run.receivedBatchCount + 1,
        expectedProducts: run.expectedProductCount,
        expiresAt: run.expiresAt.toISOString(),
        duplicate: false,
      };
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      maxWait: 5_000,
      timeout: 30_000,
    },
  );
}

async function markSyncFailed(
  client: PrismaClient,
  sessionId: string,
  error: unknown,
): Promise<void> {
  const code = error instanceof CatalogSyncError ? error.code : "SYNC_PUBLICATION_FAILED";
  const message =
    error instanceof CatalogSyncError
      ? error.message
      : "La publicación falló y el catálogo anterior se conservó.";
  await client.$transaction(async (transaction) => {
    const failed = await transaction.catalogSyncRun.updateMany({
      where: {
        id: sessionId,
        status: { in: ["RECEIVING", "PUBLISHING"] },
      },
      data: {
        status: "FAILED",
        errorCode: code.slice(0, 64),
        errorMessage: message.slice(0, 1_000),
      },
    });
    if (failed.count === 1) {
      await transaction.catalogSyncLock.updateMany({
        where: {
          id: CATALOG_SYNC_LOCK_ID,
          activeSyncRunId: sessionId,
        },
        data: {
          activeSyncRunId: null,
          acquiredAt: null,
        },
      });
    }
  });
}

function validateBatchSequence(
  batches: readonly { batchNumber: number }[],
  expectedTotal: number,
): void {
  if (batches.length !== expectedTotal) {
    throw new CatalogSyncError(
      "SYNC_BATCH_COUNT_MISMATCH",
      "La cantidad de lotes recibida no coincide con la declarada.",
      { status: 422, terminal: true },
    );
  }
  for (let index = 0; index < batches.length; index += 1) {
    if (batches[index]?.batchNumber !== index) {
      throw new CatalogSyncError(
        "SYNC_BATCH_SEQUENCE_INVALID",
        "Los lotes deben formar una secuencia continua desde cero.",
        { status: 422, terminal: true },
      );
    }
  }
}

async function publishProducts(
  transaction: Prisma.TransactionClient,
  run: {
    id: string;
    mode: "FULL" | "INCREMENTAL";
    allowLargeCatalogDrop: boolean;
  },
  products: readonly PublicCatalogProduct[],
): Promise<void> {
  const storedIdentityById = new Map<number, StoredProductIdentity>();
  for (const chunk of chunksOf(products, DATABASE_WRITE_CHUNK)) {
    const storedIdentities = await transaction.productIdentity.findMany({
      where: {
        OR: [
          { productId: { in: chunk.map((product) => product.id) } },
          { sku: { in: chunk.map((product) => product.sku) } },
          { slug: { in: chunk.map((product) => product.slug) } },
        ],
      },
      select: {
        productId: true,
        sku: true,
        slug: true,
      },
    });
    for (const identity of storedIdentities) {
      storedIdentityById.set(identity.productId, identity);
    }
  }
  const storedIdentities = [...storedIdentityById.values()];
  assertProductIdentitiesStable(products, storedIdentities);

  const newIdentities = products.filter((product) => !storedIdentityById.has(product.id));
  const identityTimestamp = new Date();
  for (const chunk of chunksOf(newIdentities, DATABASE_WRITE_CHUNK)) {
    await transaction.productIdentity.createMany({
      data: chunk.map((product) => ({
        productId: product.id,
        sku: product.sku,
        slug: product.slug,
        firstSeenAt: identityTimestamp,
        lastSeenAt: identityTimestamp,
      })),
    });
  }
  for (const chunk of chunksOf(products, DATABASE_WRITE_CHUNK)) {
    await transaction.productIdentity.updateMany({
      where: { productId: { in: chunk.map((product) => product.id) } },
      data: { lastSeenAt: identityTimestamp },
    });
  }

  const categoryBySlug = new Map<string, PublicCatalogProduct["category"]>();
  for (const product of products) {
    categoryBySlug.set(product.category.slug, product.category);
  }
  const categories = [...categoryBySlug.values()];

  if (run.mode === "FULL") {
    const currentCount = await transaction.product.count();
    assertFullCatalogSizeIsSafe({
      incomingCount: products.length,
      currentCount,
      guard: fullCatalogSizeGuardFromEnvironment(),
      allowLargeCatalogDrop: run.allowLargeCatalogDrop,
    });
    await transaction.product.deleteMany();
    await transaction.category.deleteMany();
  } else if (products.length > 0) {
    await transaction.product.deleteMany({
      where: {
        id: { in: products.map((product) => product.id) },
      },
    });
  }

  if (categories.length > 0) {
    await transaction.category.createMany({
      data: categories.map((category) => ({
        slug: category.slug,
        name: category.name,
      })),
      skipDuplicates: true,
    });
    for (const category of categories) {
      await transaction.category.update({
        where: { slug: category.slug },
        data: { name: category.name },
      });
    }
  }

  const storedCategories =
    categories.length === 0
      ? []
      : await transaction.category.findMany({
          where: {
            slug: { in: categories.map((category) => category.slug) },
          },
          select: {
            id: true,
            slug: true,
          },
        });
  const categoryIds = new Map(storedCategories.map((category) => [category.slug, category.id]));

  for (const chunk of chunksOf(products, DATABASE_WRITE_CHUNK)) {
    await transaction.product.createMany({
      data: chunk.map((product) => {
        const categoryId = categoryIds.get(product.category.slug);
        if (!categoryId) {
          throw new CatalogSyncError(
            "SYNC_CATEGORY_MISSING",
            `No se pudo resolver la categoría ${product.category.slug}.`,
            { status: 422, terminal: true },
          );
        }
        return {
          id: product.id,
          sku: product.sku,
          slug: product.slug,
          name: product.name,
          description: product.description,
          status: product.status,
          availability: product.availability,
          featured: product.featured,
          compareAtPriceCents: product.compareAtPriceCents,
          badge: product.badge,
          sourceUpdatedAt: new Date(product.sourceUpdatedAt),
          categoryId,
          publishedBySyncId: run.id,
        };
      }),
    });
  }

  const variants = products.flatMap((product) =>
    product.variants.map((variant) => ({
      productId: product.id,
      code: variant.code,
      label: variant.label,
      type: variant.type,
      availability: variant.availability,
      position: variant.position,
    })),
  );
  for (const chunk of chunksOf(variants, DATABASE_WRITE_CHUNK)) {
    await transaction.productVariant.createMany({ data: chunk });
  }

  const prices = products.flatMap((product) =>
    product.prices.map((price) => ({
      productId: product.id,
      tier: price.tier,
      minQuantity: price.minQuantity,
      unitPriceCents: price.unitPriceCents,
    })),
  );
  for (const chunk of chunksOf(prices, DATABASE_WRITE_CHUNK)) {
    await transaction.priceTier.createMany({ data: chunk });
  }

  const images = products.flatMap((product) =>
    product.images.map((image) => ({
      productId: product.id,
      url: image.url,
      altText: image.altText,
      width: image.width,
      height: image.height,
      format: image.format,
      position: image.position,
      contentHash: image.contentHash,
    })),
  );
  for (const chunk of chunksOf(images, DATABASE_WRITE_CHUNK)) {
    await transaction.productImage.createMany({ data: chunk });
  }

  if (run.mode === "FULL") {
    await transaction.category.deleteMany({
      where: {
        products: { none: {} },
      },
    });
  }
}

async function executePublicationTransaction(
  client: PrismaClient,
  run: {
    id: string;
    mode: "FULL" | "INCREMENTAL";
    sourceGeneratedAt: Date;
    allowLargeCatalogDrop: boolean;
  },
  products: readonly PublicCatalogProduct[],
): Promise<void> {
  const maxAttempts = 3;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      await client.$transaction(
        async (transaction) => {
          const transitioned = await transaction.catalogSyncRun.updateMany({
            where: {
              id: run.id,
              status: "RECEIVING",
              expiresAt: { gt: new Date() },
            },
            data: {
              status: "PUBLISHING",
            },
          });
          if (transitioned.count !== 1) {
            throw new CatalogSyncError(
              "SYNC_SESSION_CONFLICT",
              "La sesión cambió mientras se intentaba publicar.",
              { status: 409 },
            );
          }

          const newerPublication = await transaction.catalogSyncRun.findFirst({
            where: {
              id: { not: run.id },
              status: "COMPLETED",
              sourceGeneratedAt: { gt: run.sourceGeneratedAt },
            },
            select: { id: true },
          });
          if (newerPublication) {
            throw new CatalogSyncError(
              "SYNC_SNAPSHOT_STALE",
              "Existe una sincronización publicada más reciente.",
              { status: 409, terminal: true },
            );
          }

          await publishProducts(transaction, run, products);
          await transaction.catalogImportProduct.deleteMany({
            where: { syncRunId: run.id },
          });
          await transaction.catalogImportBatch.deleteMany({
            where: { syncRunId: run.id },
          });
          await transaction.catalogSyncRun.update({
            where: { id: run.id },
            data: {
              status: "COMPLETED",
              publishedProductCount: products.length,
              completedAt: new Date(),
              errorCode: null,
              errorMessage: null,
            },
          });
          const released = await transaction.catalogSyncLock.updateMany({
            where: {
              id: CATALOG_SYNC_LOCK_ID,
              activeSyncRunId: run.id,
            },
            data: {
              activeSyncRunId: null,
              acquiredAt: null,
            },
          });
          if (released.count !== 1) {
            throw new CatalogSyncError(
              "SYNC_LOCK_LOST",
              "El mutex cambió durante la publicación.",
              { status: 409 },
            );
          }
        },
        {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
          maxWait: 10_000,
          timeout: 120_000,
        },
      );
      return;
    } catch (error) {
      const retryable =
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        (error as { code?: unknown }).code === "P2034";
      if (!retryable || attempt === maxAttempts) {
        throw error;
      }
    }
  }
}

export async function completeCatalogSync(
  sessionId: string,
  input: CatalogSyncComplete,
  client: PrismaClient = getPrismaClient(),
): Promise<CatalogSyncProgress> {
  const initialRun = await client.catalogSyncRun.findUnique({
    where: { id: sessionId },
  });
  if (!initialRun) {
    throw new CatalogSyncError("SYNC_SESSION_NOT_FOUND", "La sesión de sincronización no existe.", {
      status: 404,
    });
  }
  if (initialRun.status === "COMPLETED") {
    return {
      sessionId,
      status: "COMPLETED",
      receivedProducts: initialRun.receivedProductCount,
      receivedBatches: initialRun.receivedBatchCount,
      expectedProducts: initialRun.expectedProductCount,
      expiresAt: initialRun.expiresAt.toISOString(),
    };
  }
  assertRunCanReceive(initialRun);

  if (
    input.totalProducts !== initialRun.expectedProductCount ||
    input.checksum !== initialRun.expectedChecksum
  ) {
    const declarationError = new CatalogSyncError(
      "SYNC_DECLARATION_MISMATCH",
      "El cierre no coincide con lo declarado al iniciar la sesión.",
      { status: 422, terminal: true },
    );
    await markSyncFailed(client, sessionId, declarationError);
    throw declarationError;
  }

  try {
    const run = await client.catalogSyncRun.findUniqueOrThrow({
      where: { id: sessionId },
      include: {
        stagingBatches: {
          orderBy: { batchNumber: "asc" },
          select: {
            batchNumber: true,
          },
        },
        stagingProducts: {
          orderBy: { sourceId: "asc" },
          select: {
            payload: true,
            payloadChecksum: true,
          },
        },
      },
    });

    if (
      run.receivedProductCount !== input.totalProducts ||
      run.receivedBatchCount !== input.totalBatches ||
      run.stagingProducts.length !== input.totalProducts
    ) {
      throw new CatalogSyncError(
        "SYNC_TOTALS_MISMATCH",
        "La sesión está incompleta o sus contadores no coinciden.",
        { status: 422, terminal: true },
      );
    }
    validateBatchSequence(run.stagingBatches, input.totalBatches);

    const products = run.stagingProducts.map((staged, index) => {
      const product = parsePublicCatalogProduct(staged.payload);
      const payloadChecksum = sha256Hex(canonicalStringify(product));
      if (payloadChecksum !== staged.payloadChecksum) {
        throw new CatalogSyncError(
          "SYNC_STAGING_TAMPERED",
          `El producto en posición ${index} no conserva su checksum.`,
          { status: 422, terminal: true },
        );
      }
      return product;
    });
    const finalChecksum = calculateProductsChecksum(products);
    if (finalChecksum !== input.checksum || finalChecksum !== run.expectedChecksum) {
      throw new CatalogSyncError(
        "SYNC_FINAL_CHECKSUM_MISMATCH",
        "El checksum final del catálogo no coincide.",
        { status: 422, terminal: true },
      );
    }

    await executePublicationTransaction(
      client,
      {
        id: run.id,
        mode: run.mode,
        sourceGeneratedAt: run.sourceGeneratedAt,
        allowLargeCatalogDrop: run.allowLargeCatalogDrop,
      },
      products,
    );

    return {
      sessionId,
      status: "COMPLETED",
      receivedProducts: run.receivedProductCount,
      receivedBatches: run.receivedBatchCount,
      expectedProducts: run.expectedProductCount,
      expiresAt: run.expiresAt.toISOString(),
    };
  } catch (error) {
    await markSyncFailed(client, sessionId, error);
    throw error;
  }
}
