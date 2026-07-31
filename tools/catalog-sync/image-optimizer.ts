import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, realpath, rename, stat, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

import sharp, { type Metadata } from "sharp";

import type { PublicProductImage } from "../../src/features/catalog/domain/catalog-schema";
import type { SourceImage } from "./source-schema";

const IMAGE_PIPELINE_VERSION = "v1";
const TARGET_WIDTHS = [480, 960, 1_440] as const;
const MAX_SOURCE_IMAGE_BYTES = 25 * 1_024 * 1_024;
export const MAX_SOURCE_IMAGE_PIXELS = 40_000_000;

interface StoredVariant {
  width: number;
  height: number;
  bytes: number;
  created: boolean;
}

const variantOperations = new Map<string, Promise<StoredVariant>>();

export interface ImageOptimizationStats {
  sourceBytes: number;
  optimizedBytes: number;
  generatedFiles: number;
  reusedFiles: number;
}

export interface OptimizeImageOptions {
  sourceRoot: string;
  outputDirectory: string;
  publicBaseUrl: string;
  dryRun: boolean;
}

function isInsideRoot(root: string, candidate: string): boolean {
  const relative = path.relative(root, candidate);
  return (
    relative !== "" &&
    !relative.startsWith(`..${path.sep}`) &&
    relative !== ".." &&
    !path.isAbsolute(relative)
  );
}

async function resolveSourceImage(root: string, relativePath: string): Promise<string> {
  if (path.isAbsolute(relativePath)) {
    throw new Error("Las rutas de imagen de la vista deben ser relativas.");
  }
  const [realRoot, candidate] = await Promise.all([
    realpath(root),
    realpath(path.resolve(root, relativePath)),
  ]);
  if (!isInsideRoot(realRoot, candidate)) {
    throw new Error("Una imagen intenta salir de RMS_IMAGE_SOURCE_ROOT.");
  }
  return candidate;
}

function orientedDimensions(metadata: Metadata): {
  width: number;
  height: number;
} {
  if (!metadata.width || !metadata.height) {
    throw new Error("No fue posible determinar el tamaño de una imagen.");
  }
  const swapsAxes =
    metadata.orientation !== undefined && metadata.orientation >= 5 && metadata.orientation <= 8;
  return swapsAxes
    ? { width: metadata.height, height: metadata.width }
    : { width: metadata.width, height: metadata.height };
}

async function encodeVariant(
  source: Buffer,
  width: number,
  format: "webp" | "avif",
): Promise<{ buffer: Buffer; width: number; height: number }> {
  let pipeline = sharp(source, {
    failOn: "warning",
    limitInputPixels: MAX_SOURCE_IMAGE_PIXELS,
  })
    .rotate()
    .resize({
      width,
      withoutEnlargement: true,
      fit: "inside",
    });
  pipeline =
    format === "webp"
      ? pipeline.webp({ quality: 82, effort: 5 })
      : pipeline.avif({ quality: 50, effort: 5 });

  const { data, info } = await pipeline.toBuffer({
    resolveWithObject: true,
  });
  return {
    buffer: data,
    width: info.width,
    height: info.height,
  };
}

async function writeAtomically(destination: string, contents: Buffer): Promise<boolean> {
  const temporary = `${destination}.${process.pid}.${randomUUID()}.tmp`;
  try {
    await writeFile(temporary, contents, { flag: "wx" });
    try {
      await rename(temporary, destination);
      return true;
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      const destinationInfo =
        code === "EEXIST" || code === "EPERM" ? await stat(destination).catch(() => null) : null;
      if (destinationInfo?.isFile()) {
        return false;
      }
      throw error;
    }
  } finally {
    await unlink(temporary).catch(() => undefined);
  }
}

async function readStoredVariant(
  destination: string,
  expectedFormat: "webp" | "avif",
): Promise<StoredVariant | null> {
  const existing = await stat(destination).catch(() => null);
  if (!existing?.isFile()) return null;

  const metadata = await sharp(destination).metadata();
  const dimensions = orientedDimensions(metadata);
  if (metadata.format !== expectedFormat) {
    throw new Error("Una variante optimizada existente no conserva el formato esperado.");
  }
  return {
    width: dimensions.width,
    height: dimensions.height,
    bytes: existing.size,
    created: false,
  };
}

async function ensureStoredVariant(options: {
  destination: string;
  source: Buffer;
  width: number;
  format: "webp" | "avif";
}): Promise<StoredVariant> {
  const active = variantOperations.get(options.destination);
  if (active) {
    const stored = await active;
    return { ...stored, created: false };
  }

  const operation = (async (): Promise<StoredVariant> => {
    const existing = await readStoredVariant(options.destination, options.format);
    if (existing) return existing;

    const encoded = await encodeVariant(options.source, options.width, options.format);
    const created = await writeAtomically(options.destination, encoded.buffer);
    if (!created) {
      const winner = await readStoredVariant(options.destination, options.format);
      if (!winner) {
        throw new Error("Otra optimización ganó la carrera pero no dejó un archivo válido.");
      }
      return winner;
    }
    return {
      width: encoded.width,
      height: encoded.height,
      bytes: encoded.buffer.byteLength,
      created: true,
    };
  })();
  variantOperations.set(options.destination, operation);
  try {
    return await operation;
  } finally {
    if (variantOperations.get(options.destination) === operation) {
      variantOperations.delete(options.destination);
    }
  }
}

export async function optimizeSourceImage(
  sourceImage: SourceImage,
  options: OptimizeImageOptions,
): Promise<{
  images: PublicProductImage[];
  stats: ImageOptimizationStats;
}> {
  const sourcePath = await resolveSourceImage(options.sourceRoot, sourceImage.sourcePath);
  const sourceInfo = await stat(sourcePath);
  if (!sourceInfo.isFile() || sourceInfo.size > MAX_SOURCE_IMAGE_BYTES) {
    throw new Error(`La imagen ${sourceImage.sourcePath} no es un archivo válido de hasta 25 MB.`);
  }

  const source = await readFile(sourcePath);
  const contentHash = createHash("sha256").update(source).digest("hex");
  const metadata = await sharp(source, {
    failOn: "warning",
    limitInputPixels: MAX_SOURCE_IMAGE_PIXELS,
  }).metadata();
  const dimensions = orientedDimensions(metadata);
  if (dimensions.width * dimensions.height > MAX_SOURCE_IMAGE_PIXELS) {
    throw new Error("La imagen supera el límite preventivo de 40 megapíxeles.");
  }
  const widths = [...new Set(TARGET_WIDTHS.map((width) => Math.min(width, dimensions.width)))];
  const images: PublicProductImage[] = [];
  const stats: ImageOptimizationStats = {
    sourceBytes: source.byteLength,
    optimizedBytes: 0,
    generatedFiles: 0,
    reusedFiles: 0,
  };

  if (!options.dryRun) {
    await mkdir(options.outputDirectory, { recursive: true });
  }

  for (const width of widths) {
    for (const format of ["webp", "avif"] as const) {
      const fileName = `${contentHash}-${IMAGE_PIPELINE_VERSION}-${width}.${format}`;
      const destination = path.join(options.outputDirectory, fileName);
      let outputWidth: number;
      let outputHeight: number;
      let outputBytes: number;

      if (!options.dryRun) {
        const stored = await ensureStoredVariant({
          destination,
          source,
          width,
          format,
        });
        outputWidth = stored.width;
        outputHeight = stored.height;
        outputBytes = stored.bytes;
        if (stored.created) {
          stats.generatedFiles += 1;
        } else {
          stats.reusedFiles += 1;
        }
      } else {
        const encoded = await encodeVariant(source, width, format);
        outputWidth = encoded.width;
        outputHeight = encoded.height;
        outputBytes = encoded.buffer.byteLength;
        stats.generatedFiles += 1;
      }

      stats.optimizedBytes += outputBytes;
      images.push({
        url: new URL(fileName, options.publicBaseUrl).toString(),
        altText: sourceImage.altText,
        width: outputWidth,
        height: outputHeight,
        format,
        position: sourceImage.position,
        contentHash,
      });
    }
  }

  return { images, stats };
}
