import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";

import { sha256Hex } from "../sync/checksum";

export const SYNC_SIGNATURE_VERSION = "v1" as const;
export const SYNC_SIGNATURE_MAX_SKEW_MS = 5 * 60 * 1_000;

export const syncSignatureHeaderNames = {
  timestamp: "x-sync-timestamp",
  nonce: "x-sync-nonce",
  signature: "x-sync-signature",
  contentSha256: "x-sync-content-sha256",
} as const;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const VERSIONED_SIGNATURE = /^v1=([a-f0-9]{64})$/;

export interface SyncSignatureInput {
  secret: string;
  timestamp: string;
  nonce: string;
  method: string;
  pathname: string;
  rawBody: string;
}

export interface VerifiedSyncRequest {
  timestampMs: number;
  nonce: string;
  pathname: string;
  bodySha256: string;
}

export class SyncAuthenticationError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status = 401) {
    super(message);
    this.name = "SyncAuthenticationError";
    this.code = code;
    this.status = status;
  }
}

function validateSecret(secret: string): void {
  if (Buffer.byteLength(secret, "utf8") < 32) {
    throw new SyncAuthenticationError(
      "SYNC_SECRET_INVALID",
      "CATALOG_SYNC_SECRET debe tener al menos 32 bytes.",
      503,
    );
  }
}

export function buildSyncCanonicalRequest(input: Omit<SyncSignatureInput, "secret">): string {
  return [
    input.timestamp,
    input.nonce.toLowerCase(),
    input.method.toUpperCase(),
    input.pathname,
    sha256Hex(input.rawBody),
  ].join("\n");
}

export function createSyncSignature(input: SyncSignatureInput): string {
  return createSyncSignatureForDigest({
    secret: input.secret,
    timestamp: input.timestamp,
    nonce: input.nonce,
    method: input.method,
    pathname: input.pathname,
    bodySha256: sha256Hex(input.rawBody),
  });
}

function createSyncSignatureForDigest(input: {
  secret: string;
  timestamp: string;
  nonce: string;
  method: string;
  pathname: string;
  bodySha256: string;
}): string {
  validateSecret(input.secret);
  const canonical = [
    input.timestamp,
    input.nonce.toLowerCase(),
    input.method.toUpperCase(),
    input.pathname,
    input.bodySha256,
  ].join("\n");
  const digest = createHmac("sha256", input.secret).update(canonical).digest("hex");
  return `${SYNC_SIGNATURE_VERSION}=${digest}`;
}

export function createSyncSignatureHeaders(input: {
  secret: string;
  method: string;
  pathname: string;
  rawBody: string;
  timestampMs?: number;
  nonce?: string;
}): Record<string, string> {
  const timestamp = String(input.timestampMs ?? Date.now());
  const nonce = input.nonce ?? randomUUID();
  const bodySha256 = sha256Hex(input.rawBody);
  return {
    "content-type": "application/json",
    [syncSignatureHeaderNames.timestamp]: timestamp,
    [syncSignatureHeaderNames.nonce]: nonce,
    [syncSignatureHeaderNames.contentSha256]: bodySha256,
    [syncSignatureHeaderNames.signature]: createSyncSignature({
      secret: input.secret,
      timestamp,
      nonce,
      method: input.method,
      pathname: input.pathname,
      rawBody: input.rawBody,
    }),
  };
}

export function verifySyncRequestHeaders(
  request: Request,
  options: {
    secret: string;
    nowMs?: number;
    maxSkewMs?: number;
  },
): VerifiedSyncRequest {
  validateSecret(options.secret);
  const timestamp = request.headers.get(syncSignatureHeaderNames.timestamp) ?? "";
  const nonce = request.headers.get(syncSignatureHeaderNames.nonce) ?? "";
  const providedSignature = request.headers.get(syncSignatureHeaderNames.signature) ?? "";
  const bodySha256 = request.headers.get(syncSignatureHeaderNames.contentSha256) ?? "";

  if (!/^\d{13}$/.test(timestamp)) {
    throw new SyncAuthenticationError(
      "SYNC_TIMESTAMP_INVALID",
      "La marca de tiempo de sincronización no es válida.",
    );
  }
  if (!UUID.test(nonce)) {
    throw new SyncAuthenticationError(
      "SYNC_NONCE_INVALID",
      "El nonce de sincronización no es válido.",
    );
  }
  if (!/^[a-f0-9]{64}$/.test(bodySha256)) {
    throw new SyncAuthenticationError(
      "SYNC_CONTENT_DIGEST_INVALID",
      "El hash de contenido de sincronización no es válido.",
    );
  }

  const timestampMs = Number(timestamp);
  const nowMs = options.nowMs ?? Date.now();
  const maxSkewMs = options.maxSkewMs ?? SYNC_SIGNATURE_MAX_SKEW_MS;
  if (Math.abs(nowMs - timestampMs) > maxSkewMs) {
    throw new SyncAuthenticationError(
      "SYNC_TIMESTAMP_EXPIRED",
      "La firma de sincronización expiró.",
    );
  }

  const signatureMatch = VERSIONED_SIGNATURE.exec(providedSignature);
  const providedSignatureHex = signatureMatch?.[1];
  if (!providedSignatureHex) {
    throw new SyncAuthenticationError(
      "SYNC_SIGNATURE_INVALID",
      "La firma de sincronización no es válida.",
    );
  }

  const pathname = new URL(request.url).pathname;
  const expectedSignature = createSyncSignatureForDigest({
    secret: options.secret,
    timestamp,
    nonce,
    method: request.method,
    pathname,
    bodySha256,
  }).slice(`${SYNC_SIGNATURE_VERSION}=`.length);
  const expectedBuffer = Buffer.from(expectedSignature, "hex");
  const providedBuffer = Buffer.from(providedSignatureHex, "hex");

  if (
    expectedBuffer.length !== providedBuffer.length ||
    !timingSafeEqual(expectedBuffer, providedBuffer)
  ) {
    throw new SyncAuthenticationError(
      "SYNC_SIGNATURE_INVALID",
      "La firma de sincronización no es válida.",
    );
  }

  return {
    timestampMs,
    nonce: nonce.toLowerCase(),
    pathname,
    bodySha256,
  };
}

export function assertSyncRequestBodyMatches(
  verifiedRequest: VerifiedSyncRequest,
  rawBody: string,
): void {
  const actualDigest = Buffer.from(sha256Hex(rawBody), "hex");
  const declaredDigest = Buffer.from(verifiedRequest.bodySha256, "hex");
  if (
    actualDigest.length !== declaredDigest.length ||
    !timingSafeEqual(actualDigest, declaredDigest)
  ) {
    throw new SyncAuthenticationError(
      "SYNC_CONTENT_DIGEST_MISMATCH",
      "El contenido recibido no coincide con la solicitud firmada.",
    );
  }
}

export function verifySyncRequestSignature(
  request: Request,
  rawBody: string,
  options: {
    secret: string;
    nowMs?: number;
    maxSkewMs?: number;
  },
): VerifiedSyncRequest {
  const verifiedRequest = verifySyncRequestHeaders(request, options);
  assertSyncRequestBodyMatches(verifiedRequest, rawBody);
  return verifiedRequest;
}
