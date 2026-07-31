import "server-only";

export class RequestBodyError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.name = "RequestBodyError";
    this.code = code;
    this.status = status;
  }
}

type RequestBodyReadOptions = {
  timeoutMs?: number;
};

function assertJsonContentType(request: Request): void {
  const contentType = request.headers.get("content-type")?.trim() ?? "";
  if (!/^application\/json(?:\s*;|$)/i.test(contentType)) {
    throw new RequestBodyError(
      "UNSUPPORTED_MEDIA_TYPE",
      "La solicitud requiere Content-Type application/json.",
      415,
    );
  }
}

function assertDeclaredLength(request: Request, maxBytes: number): void {
  const header = request.headers.get("content-length");
  if (header === null) return;
  if (!/^\d+$/.test(header)) {
    throw new RequestBodyError(
      "INVALID_CONTENT_LENGTH",
      "Content-Length no contiene un tamaño válido.",
      400,
    );
  }
  if (Number(header) > maxBytes) {
    throw new RequestBodyError(
      "REQUEST_TOO_LARGE",
      "La solicitud supera el tamaño permitido.",
      413,
    );
  }
}

/**
 * Lee el stream con un límite real. Content-Length es solo una optimización:
 * un cliente puede omitirlo o mentir, por eso también se cuentan los bytes.
 */
export async function readLimitedJsonText(
  request: Request,
  maxBytes: number,
  options: RequestBodyReadOptions = {},
): Promise<string> {
  assertJsonContentType(request);
  assertDeclaredLength(request, maxBytes);

  if (!request.body) return "";

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  const deadline =
    options.timeoutMs === undefined ? undefined : Date.now() + Math.max(1, options.timeoutMs);

  while (true) {
    const { done, value } = await readChunkBeforeDeadline(reader, deadline);
    if (done) break;
    totalBytes += value.byteLength;
    if (totalBytes > maxBytes) {
      await reader.cancel("request body limit exceeded").catch(() => undefined);
      throw new RequestBodyError(
        "REQUEST_TOO_LARGE",
        "La solicitud supera el tamaño permitido.",
        413,
      );
    }
    chunks.push(value);
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    throw new RequestBodyError("INVALID_UTF8", "La solicitud no contiene UTF-8 válido.", 400);
  }
}

async function readChunkBeforeDeadline(
  reader: ReadableStreamDefaultReader<Uint8Array>,
  deadline: number | undefined,
): Promise<ReadableStreamReadResult<Uint8Array>> {
  if (deadline === undefined) return reader.read();

  const remainingMs = deadline - Date.now();
  if (remainingMs <= 0) {
    await reader.cancel("request body timeout").catch(() => undefined);
    throw new RequestBodyError(
      "REQUEST_TIMEOUT",
      "La solicitud tardó demasiado en enviar su contenido.",
      408,
    );
  }

  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      reader.read(),
      new Promise<never>((_resolve, reject) => {
        timeout = setTimeout(() => {
          reject(
            new RequestBodyError(
              "REQUEST_TIMEOUT",
              "La solicitud tardó demasiado en enviar su contenido.",
              408,
            ),
          );
        }, remainingMs);
      }),
    ]);
  } catch (error) {
    if (error instanceof RequestBodyError && error.code === "REQUEST_TIMEOUT") {
      await reader.cancel("request body timeout").catch(() => undefined);
    }
    throw error;
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}

export async function readLimitedJson(
  request: Request,
  maxBytes: number,
  options: RequestBodyReadOptions = {},
): Promise<unknown> {
  const rawBody = await readLimitedJsonText(request, maxBytes, options);
  try {
    return JSON.parse(rawBody) as unknown;
  } catch {
    throw new RequestBodyError("INVALID_JSON", "La solicitud no contiene JSON válido.", 400);
  }
}
