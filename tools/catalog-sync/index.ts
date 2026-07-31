import { assertCatalogWithinBudgets, diagnoseCatalog } from "./diagnostic";
import { buildPublicCatalog } from "./build-public-catalog";
import { loadCatalogSyncToolConfig } from "./config";
import { createImagePublicationGate } from "./image-publication";
import { readCatalogFromSqlServer } from "./sql-source";
import {
  loadCatalogSyncCursor,
  persistCatalogSyncCursor,
  resolveIncrementalSince,
} from "./sync-cursor";
import { publishCatalog } from "./sync-api-client";

interface CliOptions {
  dryRun: boolean;
  mode: "FULL" | "INCREMENTAL";
  since?: Date;
  largeCatalogDropReason?: string;
}

function parseCliOptions(arguments_: readonly string[]): CliOptions {
  const dryRun = arguments_.includes("--dry-run");
  const full = arguments_.includes("--full");
  const incremental = arguments_.includes("--incremental");
  const sinceValue = arguments_
    .find((argument) => argument.startsWith("--since="))
    ?.slice("--since=".length);
  const dropOverrideArguments = arguments_.filter((argument) =>
    argument.startsWith("--allow-large-catalog-drop="),
  );
  if (dropOverrideArguments.length > 1) {
    throw new Error("Solo se permite una autorización de reducción masiva.");
  }
  const largeCatalogDropReason = dropOverrideArguments[0]
    ?.slice("--allow-large-catalog-drop=".length)
    .trim();
  if (dropOverrideArguments.length === 1 && !largeCatalogDropReason) {
    throw new Error("--allow-large-catalog-drop requiere un motivo explícito.");
  }

  if (Number(dryRun) + Number(full) + Number(incremental) !== 1) {
    throw new Error("Usá exactamente uno de: --dry-run, --full o --incremental.");
  }
  if (!incremental && sinceValue) {
    throw new Error("--since solo se permite con --incremental.");
  }
  if (largeCatalogDropReason && !full) {
    throw new Error("--allow-large-catalog-drop solo se permite junto con --full.");
  }
  if (largeCatalogDropReason && largeCatalogDropReason.length < 12) {
    throw new Error("La autorización de reducción masiva necesita un motivo de 12+ caracteres.");
  }

  const since = sinceValue ? new Date(sinceValue) : undefined;
  if (since && Number.isNaN(since.getTime())) {
    throw new Error("--since no contiene una fecha ISO válida.");
  }

  return {
    dryRun,
    mode: incremental ? "INCREMENTAL" : "FULL",
    since,
    largeCatalogDropReason,
  };
}

function formatMiB(bytes: number): number {
  return Math.round((bytes / 1_024 ** 2) * 100) / 100;
}

async function main(): Promise<void> {
  const options = parseCliOptions(process.argv.slice(2));
  const config = loadCatalogSyncToolConfig({
    requireRemote: !options.dryRun,
  });
  const cursor =
    options.mode === "INCREMENTAL" && !options.dryRun
      ? await loadCatalogSyncCursor(config.cursorFile)
      : null;
  const since =
    options.mode === "INCREMENTAL"
      ? resolveIncrementalSince({
          explicitSince: options.since,
          cursor,
        })
      : undefined;
  const sourceWindow = await readCatalogFromSqlServer({
    config: config.sql,
    since,
  });
  const sourceProducts = sourceWindow.products;
  if (options.mode === "FULL" && sourceProducts.length === 0) {
    throw new Error("La vista pública devolvió un catálogo completo vacío.");
  }

  const built = await buildPublicCatalog(sourceProducts, {
    sourceRoot: config.images.sourceRoot,
    outputDirectory: config.images.outputDirectory,
    publicBaseUrl: config.images.publicBaseUrl,
    dryRun: options.dryRun,
  });
  const diagnostic = diagnoseCatalog(built.products, built.imageStats);
  assertCatalogWithinBudgets(diagnostic);
  let verifiedPublicImageUrls: number | null = null;

  if (!options.dryRun) {
    if (!config.images.publicationMode) {
      throw new Error("No hay un modo explícito para verificar la publicación de imágenes.");
    }
    const publicationGate = createImagePublicationGate({
      mode: config.images.publicationMode,
      publicBaseUrl: config.images.publicBaseUrl,
    });
    const publication = await publicationGate.assertPublished(
      built.products.flatMap((product) => product.images),
    );
    verifiedPublicImageUrls = publication.checkedUrls;
  }

  process.stdout.write(
    `${JSON.stringify(
      {
        mode: options.dryRun ? "DRY_RUN_FULL" : options.mode,
        products: diagnostic.productCount,
        categories: diagnostic.categoryCount,
        variants: diagnostic.variantCount,
        imageVariants: diagnostic.imageVariantCount,
        publicPayloadMiB: formatMiB(diagnostic.publicPayloadBytes),
        estimatedDatabaseMiB: formatMiB(diagnostic.estimatedDatabaseBytes),
        optimizedImagesMiB: formatMiB(diagnostic.optimizedImageBytes),
        databaseWithinBudget: diagnostic.databaseWithinBudget,
        imagesWithinBudget: diagnostic.imagesWithinBudget,
        sourceUpperBound: sourceWindow.sourceUpperBound.toISOString(),
        imagePublication:
          verifiedPublicImageUrls === null
            ? "not-checked-dry-run"
            : `verified-${verifiedPublicImageUrls}`,
        largeCatalogDropOverride: options.largeCatalogDropReason
          ? "explicitly-authorized"
          : "not-authorized",
      },
      null,
      2,
    )}\n`,
  );

  if (options.dryRun) {
    return;
  }
  if (!config.remote) {
    throw new Error("No hay configuración remota para publicar.");
  }

  const result = await publishCatalog({
    baseUrl: config.remote.baseUrl,
    secret: config.remote.secret,
    mode: options.mode,
    products: built.products,
    sourceGeneratedAt: sourceWindow.sourceUpperBound.toISOString(),
    allowLargeCatalogDrop: Boolean(options.largeCatalogDropReason),
    largeCatalogDropReason: options.largeCatalogDropReason,
  });
  await persistCatalogSyncCursor(config.cursorFile, sourceWindow.sourceUpperBound);
  process.stdout.write(
    `Sincronización completada: ${result.batches} lotes, checksum ${result.checksum.slice(0, 12)}…\n`,
  );
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "Error desconocido.";
  process.stderr.write(`Sincronización cancelada: ${message}\n`);
  process.exitCode = 1;
});
