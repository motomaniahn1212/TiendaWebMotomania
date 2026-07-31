import type { PublicProductImage } from "../../src/features/catalog/domain/catalog-schema";

const PUBLICATION_ATTEMPTS = 3;
const PUBLICATION_CONCURRENCY = 8;
const PUBLICATION_TIMEOUT_MS = 10_000;

export type ImagePublicationMode = "http-verified-directory";

export interface ImagePublicationGate {
  readonly mode: ImagePublicationMode;
  assertPublished(images: readonly PublicProductImage[]): Promise<{ checkedUrls: number }>;
}

type FetchImplementation = typeof fetch;

function isExpectedPublicUrl(candidate: URL, base: URL): boolean {
  const basePath = base.pathname.endsWith("/") ? base.pathname : `${base.pathname}/`;
  return (
    candidate.protocol === "https:" &&
    candidate.origin === base.origin &&
    candidate.pathname.startsWith(basePath)
  );
}

async function requestPublishedImage(
  url: string,
  fetchImplementation: FetchImplementation,
): Promise<boolean> {
  const head = await fetchImplementation(url, {
    method: "HEAD",
    redirect: "error",
    signal: AbortSignal.timeout(PUBLICATION_TIMEOUT_MS),
  });
  const headType = head.headers.get("content-type")?.toLowerCase() ?? "";
  if (head.ok && headType.startsWith("image/")) {
    return true;
  }
  if (head.status !== 405 && head.status !== 501) {
    return false;
  }

  const ranged = await fetchImplementation(url, {
    method: "GET",
    headers: { range: "bytes=0-0" },
    redirect: "error",
    signal: AbortSignal.timeout(PUBLICATION_TIMEOUT_MS),
  });
  const rangedType = ranged.headers.get("content-type")?.toLowerCase() ?? "";
  await ranged.body?.cancel().catch(() => undefined);
  return ranged.ok && rangedType.startsWith("image/");
}

export function createImagePublicationGate(options: {
  mode: ImagePublicationMode;
  publicBaseUrl: string;
  fetchImplementation?: FetchImplementation;
}): ImagePublicationGate {
  const baseUrl = new URL(options.publicBaseUrl);
  if (baseUrl.protocol !== "https:") {
    throw new Error("La verificación pública de imágenes requiere una URL base HTTPS.");
  }
  const fetchImplementation = options.fetchImplementation ?? fetch;

  return {
    mode: options.mode,
    async assertPublished(images) {
      const urls = [...new Set(images.map((image) => image.url))];
      for (const value of urls) {
        const url = new URL(value);
        if (!isExpectedPublicUrl(url, baseUrl)) {
          throw new Error("Una imagen quedó fuera de la URL base pública configurada.");
        }
      }

      let nextIndex = 0;
      async function worker(): Promise<void> {
        while (true) {
          const index = nextIndex;
          nextIndex += 1;
          const url = urls[index];
          if (!url) return;

          let published = false;
          for (let attempt = 1; attempt <= PUBLICATION_ATTEMPTS; attempt += 1) {
            try {
              published = await requestPublishedImage(url, fetchImplementation);
            } catch {
              published = false;
            }
            if (published) break;
            if (attempt < PUBLICATION_ATTEMPTS) {
              await new Promise((resolve) => setTimeout(resolve, attempt * 300));
            }
          }
          if (!published) {
            throw new Error(
              "El almacenamiento público no confirmó una imagen; el catálogo no se publicará.",
            );
          }
        }
      }

      await Promise.all(
        Array.from(
          { length: Math.max(1, Math.min(PUBLICATION_CONCURRENCY, urls.length || 1)) },
          () => worker(),
        ),
      );
      return { checkedUrls: urls.length };
    },
  };
}
