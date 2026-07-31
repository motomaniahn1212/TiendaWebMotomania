export class CatalogSyncError extends Error {
  readonly code: string;
  readonly status: number;
  readonly terminal: boolean;

  constructor(
    code: string,
    message: string,
    options: { status?: number; terminal?: boolean } = {},
  ) {
    super(message);
    this.name = "CatalogSyncError";
    this.code = code;
    this.status = options.status ?? 400;
    this.terminal = options.terminal ?? false;
  }
}

export function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}
