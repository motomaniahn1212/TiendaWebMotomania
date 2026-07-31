import { createHash } from "node:crypto";

import {
  CATALOG_BATCH_SIZE,
  CATALOG_SCHEMA_VERSION,
  type CatalogSyncMode,
  type PublicCatalogProduct,
} from "../../src/features/catalog/domain/catalog-schema";
import { calculateProductsChecksum, canonicalStringify } from "../../src/server/sync/checksum";
import { createSyncSignatureHeaders } from "../../src/server/security/sync-signature";

export const MAX_SYNC_BATCH_BODY_BYTES = 7 * 1_024 * 1_024;

interface SyncApiResponse {
  ok: boolean;
  sessionId?: string;
  status?: string;
  error?: {
    code?: string;
    message?: string;
  };
}

class SyncApiRequestError extends Error {
  constructor(
    message: string,
    readonly retryable: boolean,
  ) {
    super(message);
    this.name = "SyncApiRequestError";
  }
}

async function postSignedJson(
  baseUrl: string,
  secret: string,
  pathname: string,
  body: unknown,
): Promise<SyncApiResponse> {
  const rawBody = canonicalStringify(body);
  if (Buffer.byteLength(rawBody, "utf8") > MAX_SYNC_BATCH_BODY_BYTES) {
    throw new Error("Una solicitud de sincronización supera el límite seguro de 7 MB.");
  }
  const url = new URL(pathname.replace(/^\//, ""), baseUrl);
  let lastError: Error | undefined;

  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: createSyncSignatureHeaders({
          secret,
          method: "POST",
          pathname: url.pathname,
          rawBody,
        }),
        body: rawBody,
        signal: AbortSignal.timeout(180_000),
      });
      const payload = (await response.json().catch(() => null)) as SyncApiResponse | null;
      if (response.ok && payload?.ok) {
        return payload;
      }

      const code = payload?.error?.code ?? `HTTP_${response.status}`;
      const message = payload?.error?.message ?? "La API de sincronización rechazó la solicitud.";
      const requestError = new SyncApiRequestError(
        `${code}: ${message}`,
        response.status >= 500 || response.status === 429,
      );
      lastError = requestError;
      if (!requestError.retryable || attempt === 3) {
        throw requestError;
      }
    } catch (error) {
      lastError = error instanceof Error ? error : new Error("Error de red desconocido.");
      if ((lastError instanceof SyncApiRequestError && !lastError.retryable) || attempt === 3) {
        throw lastError;
      }
    }
    await new Promise((resolve) => setTimeout(resolve, attempt * 250));
  }

  throw lastError ?? new Error("La API de sincronización no respondió.");
}

export function createCatalogSyncRequestId(input: {
  mode: CatalogSyncMode;
  checksum: string;
  sourceGeneratedAt: string;
  allowLargeCatalogDrop?: boolean;
  largeCatalogDropReason?: string;
}): string {
  const bytes = createHash("sha256")
    .update(
      [
        String(CATALOG_SCHEMA_VERSION),
        input.mode,
        input.sourceGeneratedAt,
        input.checksum,
        String(input.allowLargeCatalogDrop ?? false),
        input.largeCatalogDropReason ?? "",
      ].join("\n"),
    )
    .digest()
    .subarray(0, 16);
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x50;
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
  const hex = bytes.toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function catalogBatchBody(products: readonly PublicCatalogProduct[], batchNumber: number) {
  return {
    batchNumber,
    batchChecksum: calculateProductsChecksum(products),
    products,
  };
}

export function catalogBatchBodyByteLength(
  products: readonly PublicCatalogProduct[],
  batchNumber: number,
): number {
  return Buffer.byteLength(canonicalStringify(catalogBatchBody(products, batchNumber)), "utf8");
}

export function createCatalogBatches(
  products: readonly PublicCatalogProduct[],
): PublicCatalogProduct[][] {
  const batches: PublicCatalogProduct[][] = [];
  let current: PublicCatalogProduct[] = [];

  for (const product of products) {
    const candidate = [...current, product];
    const batchNumber = batches.length;
    const exceedsCount = candidate.length > CATALOG_BATCH_SIZE;
    const exceedsBytes =
      !exceedsCount &&
      catalogBatchBodyByteLength(candidate, batchNumber) > MAX_SYNC_BATCH_BODY_BYTES;

    if (exceedsCount || exceedsBytes) {
      if (current.length === 0) {
        throw new Error(`El producto ${product.id} no cabe en una solicitud de 7 MB.`);
      }
      batches.push(current);
      current = [product];
      if (catalogBatchBodyByteLength(current, batches.length) > MAX_SYNC_BATCH_BODY_BYTES) {
        throw new Error(`El producto ${product.id} no cabe en una solicitud de 7 MB.`);
      }
    } else {
      current = candidate;
    }
  }

  if (current.length > 0) batches.push(current);
  return batches;
}

export async function publishCatalog(options: {
  baseUrl: string;
  secret: string;
  mode: CatalogSyncMode;
  products: readonly PublicCatalogProduct[];
  sourceGeneratedAt: string;
  requestId?: string;
  allowLargeCatalogDrop?: boolean;
  largeCatalogDropReason?: string;
}): Promise<{ sessionId: string; checksum: string; batches: number }> {
  const products = [...options.products].sort((left, right) => left.id - right.id);
  const checksum = calculateProductsChecksum(products);
  const batches = createCatalogBatches(products);
  const requestId =
    options.requestId ??
    createCatalogSyncRequestId({
      mode: options.mode,
      checksum,
      sourceGeneratedAt: options.sourceGeneratedAt,
      allowLargeCatalogDrop: options.allowLargeCatalogDrop,
      largeCatalogDropReason: options.largeCatalogDropReason,
    });
  const start = await postSignedJson(
    options.baseUrl,
    options.secret,
    "/api/internal/catalog-sync/start",
    {
      schemaVersion: CATALOG_SCHEMA_VERSION,
      requestId,
      mode: options.mode,
      expectedProductCount: products.length,
      expectedChecksum: checksum,
      sourceGeneratedAt: options.sourceGeneratedAt,
      allowLargeCatalogDrop: options.allowLargeCatalogDrop ?? false,
      ...(options.largeCatalogDropReason
        ? { largeCatalogDropReason: options.largeCatalogDropReason }
        : {}),
    },
  );
  if (!start.sessionId) {
    throw new Error("La API no devolvió un identificador de sesión.");
  }
  if (start.status === "COMPLETED") {
    return {
      sessionId: start.sessionId,
      checksum,
      batches: batches.length,
    };
  }

  for (const [batchNumber, batchProducts] of batches.entries()) {
    await postSignedJson(
      options.baseUrl,
      options.secret,
      `/api/internal/catalog-sync/${start.sessionId}/batch`,
      catalogBatchBody(batchProducts, batchNumber),
    );
  }

  await postSignedJson(
    options.baseUrl,
    options.secret,
    `/api/internal/catalog-sync/${start.sessionId}/complete`,
    {
      totalProducts: products.length,
      totalBatches: batches.length,
      checksum,
    },
  );

  return {
    sessionId: start.sessionId,
    checksum,
    batches: batches.length,
  };
}
