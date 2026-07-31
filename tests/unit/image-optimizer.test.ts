import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import {
  MAX_SOURCE_IMAGE_PIXELS,
  optimizeSourceImage,
} from "../../tools/catalog-sync/image-optimizer";

const temporaryDirectories: string[] = [];

afterEach(async () => {
  await Promise.all(
    temporaryDirectories
      .splice(0)
      .map((directory) => rm(directory, { recursive: true, force: true })),
  );
});

async function temporaryImageWorkspace(): Promise<{
  root: string;
  output: string;
}> {
  const root = await mkdtemp(path.join(os.tmpdir(), "motomania-images-"));
  temporaryDirectories.push(root);
  return {
    root,
    output: path.join(root, "output"),
  };
}

describe("optimizador privado de imágenes", () => {
  it("deduplica destinos cuando dos productos comparten el mismo contenido", async () => {
    const workspace = await temporaryImageWorkspace();
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="10"><rect width="1500" height="10" fill="red"/></svg>`;
    await Promise.all([
      writeFile(path.join(workspace.root, "a.svg"), svg),
      writeFile(path.join(workspace.root, "b.svg"), svg),
    ]);
    const options = {
      sourceRoot: workspace.root,
      outputDirectory: workspace.output,
      publicBaseUrl: "https://cdn.example.test/products/",
      dryRun: false,
    };

    const results = await Promise.all([
      optimizeSourceImage({ sourcePath: "a.svg", altText: "A", position: 0 }, options),
      optimizeSourceImage({ sourcePath: "b.svg", altText: "B", position: 1 }, options),
    ]);

    expect(results.reduce((total, result) => total + result.stats.generatedFiles, 0)).toBe(6);
    expect(results.reduce((total, result) => total + result.stats.reusedFiles, 0)).toBe(6);
    await expect(readdir(workspace.output)).resolves.toHaveLength(6);
    expect(results[0]?.images[0]?.altText).toBe("A");
    expect(results[1]?.images[0]?.altText).toBe("B");
  });

  it("rechaza dimensiones que exceden el límite explícito de píxeles", async () => {
    const workspace = await temporaryImageWorkspace();
    const width = 10_000;
    const height = Math.floor(MAX_SOURCE_IMAGE_PIXELS / width) + 1;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"></svg>`;
    await writeFile(path.join(workspace.root, "oversized.svg"), svg);

    await expect(
      optimizeSourceImage(
        { sourcePath: "oversized.svg", altText: "Grande", position: 0 },
        {
          sourceRoot: workspace.root,
          outputDirectory: workspace.output,
          publicBaseUrl: "https://cdn.example.test/products/",
          dryRun: true,
        },
      ),
    ).rejects.toThrow(/pixel|megapíxel|limit/i);
  });
});
