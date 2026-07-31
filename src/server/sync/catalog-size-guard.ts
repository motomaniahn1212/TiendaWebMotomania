import "server-only";

import { CatalogSyncError } from "./sync-error";

export type FullCatalogSizeGuard = {
  minimumProducts: number;
  maximumDropPercent: number;
};

function parsePositiveInteger(value: string | undefined, fallback: number): number {
  if (value === undefined || value === "") return fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 100_000) {
    throw new CatalogSyncError(
      "SYNC_CATALOG_SIZE_GUARD_CONFIG_INVALID",
      "CATALOG_FULL_SYNC_MIN_PRODUCTS debe ser un entero entre 1 y 100000.",
      { status: 503 },
    );
  }
  return parsed;
}

function parsePercentage(value: string | undefined, fallback: number): number {
  if (value === undefined || value === "") return fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > 50) {
    throw new CatalogSyncError(
      "SYNC_CATALOG_SIZE_GUARD_CONFIG_INVALID",
      "CATALOG_FULL_SYNC_MAX_DROP_PERCENT debe ser un entero entre 0 y 50.",
      { status: 503 },
    );
  }
  return parsed;
}

export function fullCatalogSizeGuardFromEnvironment(
  environment: NodeJS.ProcessEnv = process.env,
): FullCatalogSizeGuard {
  return {
    minimumProducts: parsePositiveInteger(
      environment.CATALOG_FULL_SYNC_MIN_PRODUCTS,
      environment.NODE_ENV === "production" ? 1_000 : 1,
    ),
    maximumDropPercent: parsePercentage(environment.CATALOG_FULL_SYNC_MAX_DROP_PERCENT, 20),
  };
}

export function assertFullCatalogSizeIsSafe(input: {
  incomingCount: number;
  currentCount: number;
  guard: FullCatalogSizeGuard;
  allowLargeCatalogDrop: boolean;
}): void {
  if (input.allowLargeCatalogDrop) return;

  if (input.incomingCount < input.guard.minimumProducts) {
    throw new CatalogSyncError(
      "SYNC_CATALOG_SIZE_GUARD",
      `La sincronización completa trae ${input.incomingCount} productos; el mínimo configurado es ${input.guard.minimumProducts}.`,
      { status: 409, terminal: true },
    );
  }

  if (input.currentCount <= 0 || input.incomingCount >= input.currentCount) return;
  const dropPercent = ((input.currentCount - input.incomingCount) / input.currentCount) * 100;
  if (dropPercent > input.guard.maximumDropPercent) {
    throw new CatalogSyncError(
      "SYNC_CATALOG_SIZE_GUARD",
      `La sincronización reduciría el catálogo ${dropPercent.toFixed(1)}%; el máximo configurado es ${input.guard.maximumDropPercent}%.`,
      { status: 409, terminal: true },
    );
  }
}
