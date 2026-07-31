import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

import { z } from "zod";

export const CATALOG_SYNC_CURSOR_VERSION = 1 as const;

/**
 * Incrementals intentionally reread the last five minutes. Replacing a product
 * by stable ID is idempotent, and this overlap closes the race where SQL Server
 * updates a row after it was scanned but before the successful upper bound is
 * persisted. The cursor itself always advances to the SQL Server upper bound,
 * never to the workstation clock.
 */
export const INCREMENTAL_CURSOR_OVERLAP_MS = 5 * 60 * 1_000;

const catalogSyncCursorSchema = z
  .object({
    version: z.literal(CATALOG_SYNC_CURSOR_VERSION),
    sourceUpperBound: z.string().datetime({ offset: true }),
    persistedAt: z.string().datetime({ offset: true }),
  })
  .strict();

export interface CatalogSyncCursor {
  version: typeof CATALOG_SYNC_CURSOR_VERSION;
  sourceUpperBound: string;
  persistedAt: string;
}

export async function loadCatalogSyncCursor(filePath: string): Promise<CatalogSyncCursor | null> {
  let raw: string;
  try {
    raw = await readFile(filePath, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return null;
    }
    throw error;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw) as unknown;
  } catch {
    throw new Error("El cursor local de sincronización no contiene JSON válido.");
  }
  return catalogSyncCursorSchema.parse(parsed);
}

export function resolveIncrementalSince(options: {
  explicitSince?: Date;
  cursor: CatalogSyncCursor | null;
}): Date {
  if (options.explicitSince) {
    return new Date(options.explicitSince);
  }
  if (!options.cursor) {
    throw new Error(
      "No existe cursor incremental. Ejecutá primero una sincronización completa o usá --since.",
    );
  }

  const upperBound = new Date(options.cursor.sourceUpperBound);
  return new Date(upperBound.getTime() - INCREMENTAL_CURSOR_OVERLAP_MS);
}

export async function persistCatalogSyncCursor(
  filePath: string,
  sourceUpperBound: Date,
  persistedAt = new Date(),
): Promise<CatalogSyncCursor> {
  if (Number.isNaN(sourceUpperBound.getTime()) || Number.isNaN(persistedAt.getTime())) {
    throw new Error("No se puede persistir un cursor con fechas inválidas.");
  }

  const previous = await loadCatalogSyncCursor(filePath);
  if (previous && new Date(previous.sourceUpperBound).getTime() > sourceUpperBound.getTime()) {
    throw new Error("El cursor local se negó a retroceder a un snapshot anterior.");
  }

  const cursor = catalogSyncCursorSchema.parse({
    version: CATALOG_SYNC_CURSOR_VERSION,
    sourceUpperBound: sourceUpperBound.toISOString(),
    persistedAt: persistedAt.toISOString(),
  });
  const directory = path.dirname(filePath);
  const temporary = path.join(directory, `.${path.basename(filePath)}.${randomUUID()}.tmp`);
  await mkdir(directory, { recursive: true });
  try {
    await writeFile(temporary, `${JSON.stringify(cursor, null, 2)}\n`, {
      encoding: "utf8",
      flag: "wx",
      mode: 0o600,
    });
    await rename(temporary, filePath);
  } finally {
    await unlink(temporary).catch(() => undefined);
  }
  return cursor;
}
