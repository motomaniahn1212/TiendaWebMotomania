import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import {
  INCREMENTAL_CURSOR_OVERLAP_MS,
  loadCatalogSyncCursor,
  persistCatalogSyncCursor,
  resolveIncrementalSince,
} from "../../tools/catalog-sync/sync-cursor";

const temporaryDirectories: string[] = [];

afterEach(async () => {
  await Promise.all(
    temporaryDirectories
      .splice(0)
      .map((directory) => rm(directory, { recursive: true, force: true })),
  );
});

describe("cursor local de sincronización", () => {
  it("relee una ventana solapada desde el último upper bound exitoso", () => {
    const upperBound = new Date("2026-07-30T18:00:00.000Z");
    const since = resolveIncrementalSince({
      cursor: {
        version: 1,
        sourceUpperBound: upperBound.toISOString(),
        persistedAt: "2026-07-30T18:00:01.000Z",
      },
    });

    expect(since.getTime()).toBe(upperBound.getTime() - INCREMENTAL_CURSOR_OVERLAP_MS);
  });

  it("exige full inicial o --since cuando aún no existe cursor", () => {
    expect(() => resolveIncrementalSince({ cursor: null })).toThrow(/no existe cursor/i);
    expect(
      resolveIncrementalSince({
        cursor: null,
        explicitSince: new Date("2026-07-30T17:00:00.000Z"),
      }).toISOString(),
    ).toBe("2026-07-30T17:00:00.000Z");
  });

  it("persiste atómicamente y nunca permite retroceder", async () => {
    const directory = await mkdtemp(path.join(os.tmpdir(), "motomania-cursor-"));
    temporaryDirectories.push(directory);
    const cursorPath = path.join(directory, "state", "cursor.json");
    const firstUpperBound = new Date("2026-07-30T18:00:00.000Z");

    await persistCatalogSyncCursor(
      cursorPath,
      firstUpperBound,
      new Date("2026-07-30T18:00:01.000Z"),
    );
    await expect(loadCatalogSyncCursor(cursorPath)).resolves.toMatchObject({
      version: 1,
      sourceUpperBound: firstUpperBound.toISOString(),
    });
    await expect(
      persistCatalogSyncCursor(cursorPath, new Date("2026-07-30T17:59:59.999Z")),
    ).rejects.toThrow(/se negó a retroceder/i);
  });
});
