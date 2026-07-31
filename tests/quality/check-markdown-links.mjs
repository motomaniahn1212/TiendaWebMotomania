import { readdir, stat } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const ignoredDirectories = new Set([
  ".git",
  ".next",
  "coverage",
  "node_modules",
  "playwright-report",
  "test-results",
]);

async function markdownFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map(async (entry) => {
      if (entry.isDirectory()) {
        if (ignoredDirectories.has(entry.name)) return [];
        return markdownFiles(path.join(directory, entry.name));
      }
      return entry.isFile() && entry.name.toLowerCase().endsWith(".md")
        ? [path.join(directory, entry.name)]
        : [];
    }),
  );
  return nested.flat();
}

function localTargets(markdown) {
  const targets = [];
  const linkPattern = /!?\[[^\]]*]\(([^)\s]+)(?:\s+["'][^"']*["'])?\)/g;
  for (const match of markdown.matchAll(linkPattern)) {
    const raw = match[1]?.replace(/^<|>$/g, "");
    if (!raw || raw.startsWith("#") || /^(?:https?:|mailto:|tel:|data:)/i.test(raw)) {
      continue;
    }
    targets.push(raw);
  }
  return targets;
}

async function exists(target) {
  try {
    await stat(target);
    return true;
  } catch {
    return false;
  }
}

const files = await markdownFiles(root);
const failures = [];

for (const file of files) {
  const markdown = await import("node:fs/promises").then(({ readFile }) => readFile(file, "utf8"));
  for (const rawTarget of localTargets(markdown)) {
    const withoutFragment = rawTarget.split("#", 1)[0];
    if (!withoutFragment) continue;

    let decodedTarget;
    try {
      decodedTarget = decodeURIComponent(withoutFragment);
    } catch {
      failures.push({
        file: path.relative(root, file),
        target: rawTarget,
        reason: "URL local mal codificada",
      });
      continue;
    }

    const resolved = path.resolve(path.dirname(file), decodedTarget);
    if (!(await exists(resolved))) {
      failures.push({
        file: path.relative(root, file),
        target: rawTarget,
        reason: "destino inexistente",
      });
    }
  }
}

if (failures.length > 0) {
  console.error("Enlaces Markdown locales inválidos:");
  for (const failure of failures) {
    console.error(`- ${failure.file}: ${failure.target} (${failure.reason})`);
  }
  process.exitCode = 1;
} else {
  console.log(`PASÓ: ${files.length} archivos Markdown, todos los enlaces locales existen.`);
}
