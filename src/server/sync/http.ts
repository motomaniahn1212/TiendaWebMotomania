import "server-only";

import { ZodError } from "zod";

import { ForbiddenCatalogFieldError } from "../../features/catalog/domain/catalog-schema";
import { readLimitedJsonText, RequestBodyError } from "../http/request-body";
import {
  assertSyncRequestBodyMatches,
  SyncAuthenticationError,
  verifySyncRequestHeaders,
} from "../security/sync-signature";
import { consumeSyncRequestNonce } from "./catalog-sync-service";
import { CatalogSyncError } from "./sync-error";

const MAX_SYNC_REQUEST_BYTES = 8 * 1_024 * 1_024;
const MAX_CONCURRENT_SYNC_BODIES = 2;
const SYNC_BODY_TIMEOUT_MS = 30_000;
let activeSyncBodies = 0;

function acquireSyncIngressPermit(): () => void {
  if (activeSyncBodies >= MAX_CONCURRENT_SYNC_BODIES) {
    throw new CatalogSyncError(
      "SYNC_INGRESS_BUSY",
      "La API de sincronización está procesando el máximo de cargas simultáneas.",
      { status: 429 },
    );
  }
  activeSyncBodies += 1;

  let released = false;
  return () => {
    if (released) return;
    released = true;
    activeSyncBodies = Math.max(0, activeSyncBodies - 1);
  };
}

export async function readAuthenticatedSyncBody(request: Request): Promise<string> {
  const requestUrl = new URL(request.url);
  const forwardedProtocol = request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim()
    .toLowerCase();
  if (
    process.env.NODE_ENV === "production" &&
    requestUrl.protocol !== "https:" &&
    forwardedProtocol !== "https"
  ) {
    throw new CatalogSyncError(
      "SYNC_HTTPS_REQUIRED",
      "La sincronización de producción requiere HTTPS.",
      { status: 426 },
    );
  }

  const secret = process.env.CATALOG_SYNC_SECRET ?? "";
  const verifiedRequest = verifySyncRequestHeaders(request, {
    secret,
  });
  await consumeSyncRequestNonce(verifiedRequest);

  const releaseIngressPermit = acquireSyncIngressPermit();
  let rawBody: string;
  try {
    rawBody = await readLimitedJsonText(request, MAX_SYNC_REQUEST_BYTES, {
      timeoutMs: SYNC_BODY_TIMEOUT_MS,
    });
  } catch (error) {
    if (error instanceof RequestBodyError) {
      throw mapSyncRequestBodyError(error);
    }
    throw error;
  } finally {
    releaseIngressPermit();
  }

  assertSyncRequestBodyMatches(verifiedRequest, rawBody);
  return rawBody;
}

function mapSyncRequestBodyError(error: RequestBodyError): CatalogSyncError {
  switch (error.code) {
    case "UNSUPPORTED_MEDIA_TYPE":
      return new CatalogSyncError(
        "SYNC_CONTENT_TYPE_INVALID",
        "La sincronización requiere Content-Type application/json.",
        { status: error.status },
      );
    case "REQUEST_TOO_LARGE":
      return new CatalogSyncError(
        "SYNC_BODY_TOO_LARGE",
        "El cuerpo de sincronización excede 8 MB.",
        { status: error.status },
      );
    case "INVALID_CONTENT_LENGTH":
      return new CatalogSyncError(
        "SYNC_CONTENT_LENGTH_INVALID",
        "Content-Length no contiene un tamaño válido.",
        { status: error.status },
      );
    case "INVALID_UTF8":
      return new CatalogSyncError(
        "SYNC_BODY_INVALID_UTF8",
        "El cuerpo de sincronización no contiene UTF-8 válido.",
        { status: error.status },
      );
    case "REQUEST_TIMEOUT":
      return new CatalogSyncError(
        "SYNC_BODY_TIMEOUT",
        "La carga de sincronización tardó más de 30 segundos.",
        { status: error.status },
      );
    default:
      return new CatalogSyncError(
        "SYNC_BODY_INVALID",
        "El cuerpo de sincronización no es válido.",
        {
          status: error.status,
        },
      );
  }
}

export function parseSyncJson(rawBody: string): unknown {
  try {
    return JSON.parse(rawBody) as unknown;
  } catch {
    throw new CatalogSyncError(
      "SYNC_JSON_INVALID",
      "El cuerpo de sincronización no contiene JSON válido.",
      { status: 400 },
    );
  }
}

export async function syncRouteResponse(action: () => Promise<unknown>): Promise<Response> {
  try {
    const result = await action();
    return Response.json({ ok: true, ...asResponseObject(result) });
  } catch (error) {
    if (error instanceof SyncAuthenticationError) {
      return Response.json(
        {
          ok: false,
          error: {
            code: error.code,
            message: error.message,
          },
        },
        { status: error.status },
      );
    }
    if (error instanceof CatalogSyncError) {
      return Response.json(
        {
          ok: false,
          error: {
            code: error.code,
            message: error.message,
          },
        },
        { status: error.status },
      );
    }
    if (error instanceof ForbiddenCatalogFieldError) {
      return Response.json(
        {
          ok: false,
          error: {
            code: "SYNC_FORBIDDEN_FIELDS",
            message: "El lote contiene campos que nunca pueden publicarse.",
          },
        },
        { status: 422 },
      );
    }
    if (error instanceof ZodError) {
      return Response.json(
        {
          ok: false,
          error: {
            code: "SYNC_VALIDATION_FAILED",
            message: "Los datos públicos no cumplen el contrato.",
            issues: error.issues.slice(0, 20).map((issue) => ({
              path: issue.path.join("."),
              message: issue.message,
            })),
          },
        },
        { status: 422 },
      );
    }

    return Response.json(
      {
        ok: false,
        error: {
          code: "SYNC_INTERNAL_ERROR",
          message: "La sincronización no pudo procesarse.",
        },
      },
      { status: 500 },
    );
  }
}

function asResponseObject(value: unknown): Record<string, unknown> {
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return { result: value };
}

export function assertValidSyncSessionId(sessionId: string): void {
  if (!/^[a-z0-9]{20,30}$/.test(sessionId)) {
    throw new CatalogSyncError(
      "SYNC_SESSION_ID_INVALID",
      "El identificador de sesión no es válido.",
      { status: 400 },
    );
  }
}
