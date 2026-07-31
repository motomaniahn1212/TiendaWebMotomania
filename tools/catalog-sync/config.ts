import path from "node:path";

import { z } from "zod";

const environmentSchema = z
  .object({
    RMS_SQL_SERVER: z.string().trim().min(1),
    RMS_SQL_PORT: z.coerce.number().int().min(1).max(65_535).default(1433),
    RMS_SQL_DATABASE: z.string().trim().min(1),
    RMS_SQL_USER: z.string().trim().min(1),
    RMS_SQL_PASSWORD: z.string().min(1),
    RMS_SQL_PUBLIC_VIEW: z
      .string()
      .trim()
      .regex(
        /^[A-Za-z_][A-Za-z0-9_]*\.[A-Za-z_][A-Za-z0-9_]*$/,
        "RMS_SQL_PUBLIC_VIEW debe usar el formato esquema.vista.",
      ),
    RMS_IMAGE_SOURCE_ROOT: z.string().trim().min(1),
    CATALOG_IMAGE_OUTPUT_DIR: z.string().trim().min(1),
    CATALOG_IMAGE_PUBLIC_BASE_URL: z.string().url(),
    CATALOG_IMAGE_PUBLICATION_MODE: z.enum(["http-verified-directory"]).optional(),
    CATALOG_SYNC_BASE_URL: z.string().url().optional(),
    CATALOG_SYNC_SECRET: z.string().min(32).optional(),
    CATALOG_SYNC_CURSOR_FILE: z.string().trim().min(1).optional(),
  })
  .passthrough();

export interface CatalogSyncToolConfig {
  sql: {
    server: string;
    port: number;
    database: string;
    user: string;
    password: string;
    publicView: string;
  };
  images: {
    sourceRoot: string;
    outputDirectory: string;
    publicBaseUrl: string;
    publicationMode?: "http-verified-directory";
  };
  cursorFile: string;
  remote?: {
    baseUrl: string;
    secret: string;
  };
}

export function loadCatalogSyncToolConfig(options: {
  requireRemote: boolean;
  environment?: NodeJS.ProcessEnv;
}): CatalogSyncToolConfig {
  const parsed = environmentSchema.parse(options.environment ?? process.env);
  if (options.requireRemote && (!parsed.CATALOG_SYNC_BASE_URL || !parsed.CATALOG_SYNC_SECRET)) {
    throw new Error("Faltan CATALOG_SYNC_BASE_URL o CATALOG_SYNC_SECRET para publicar.");
  }
  if (options.requireRemote && !parsed.CATALOG_IMAGE_PUBLICATION_MODE) {
    throw new Error(
      "Falta CATALOG_IMAGE_PUBLICATION_MODE=http-verified-directory; no se publicarán URLs sin verificar.",
    );
  }

  if (parsed.CATALOG_SYNC_BASE_URL && !isAllowedSyncEndpoint(parsed.CATALOG_SYNC_BASE_URL)) {
    throw new Error("CATALOG_SYNC_BASE_URL debe usar HTTPS (HTTP solo se permite en localhost).");
  }
  if (
    options.requireRemote &&
    new URL(parsed.CATALOG_IMAGE_PUBLIC_BASE_URL).protocol !== "https:"
  ) {
    throw new Error("CATALOG_IMAGE_PUBLIC_BASE_URL debe usar HTTPS al publicar.");
  }

  return {
    sql: {
      server: parsed.RMS_SQL_SERVER,
      port: parsed.RMS_SQL_PORT,
      database: parsed.RMS_SQL_DATABASE,
      user: parsed.RMS_SQL_USER,
      password: parsed.RMS_SQL_PASSWORD,
      publicView: parsed.RMS_SQL_PUBLIC_VIEW,
    },
    images: {
      sourceRoot: path.resolve(parsed.RMS_IMAGE_SOURCE_ROOT),
      outputDirectory: path.resolve(parsed.CATALOG_IMAGE_OUTPUT_DIR),
      publicBaseUrl: ensureTrailingSlash(parsed.CATALOG_IMAGE_PUBLIC_BASE_URL),
      ...(parsed.CATALOG_IMAGE_PUBLICATION_MODE
        ? { publicationMode: parsed.CATALOG_IMAGE_PUBLICATION_MODE }
        : {}),
    },
    cursorFile: path.resolve(
      parsed.CATALOG_SYNC_CURSOR_FILE ??
        path.join(process.cwd(), ".data", "catalog-sync-cursor.json"),
    ),
    ...(parsed.CATALOG_SYNC_BASE_URL && parsed.CATALOG_SYNC_SECRET
      ? {
          remote: {
            baseUrl: ensureTrailingSlash(parsed.CATALOG_SYNC_BASE_URL),
            secret: parsed.CATALOG_SYNC_SECRET,
          },
        }
      : {}),
  };
}

function ensureTrailingSlash(url: string): string {
  return url.endsWith("/") ? url : `${url}/`;
}

function isAllowedSyncEndpoint(value: string): boolean {
  const url = new URL(value);
  return (
    url.protocol === "https:" ||
    (url.protocol === "http:" && (url.hostname === "localhost" || url.hostname === "127.0.0.1"))
  );
}
