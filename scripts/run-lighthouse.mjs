import { spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { launch } from "chrome-launcher";
import lighthouse from "lighthouse";

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const baseUrl = "http://127.0.0.1:3000";
const serverEnvironment = {
  ...process.env,
  DATABASE_URL: "",
  OPENAI_API_KEY: "",
  CATALOG_ALLOW_DEMO: "true",
  NEXT_PUBLIC_SITE_URL: baseUrl,
};
const server = spawn(
  process.execPath,
  [path.join(workspace, "node_modules/next/dist/bin/next"), "start", "-H", "127.0.0.1"],
  {
    cwd: workspace,
    env: serverEnvironment,
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  },
);

let serverLog = "";
server.stdout.on("data", (chunk) => {
  serverLog += chunk.toString();
});
server.stderr.on("data", (chunk) => {
  serverLog += chunk.toString();
});

async function waitForServer() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    if (server.exitCode !== null) {
      throw new Error(`El servidor terminó antes de tiempo.\n${serverLog.slice(-2_000)}`);
    }
    try {
      const response = await fetch(`${baseUrl}/api/health`, {
        signal: AbortSignal.timeout(1_000),
      });
      if (response.ok) return;
    } catch {
      // El servidor todavía está iniciando.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`El servidor no inició a tiempo.\n${serverLog.slice(-2_000)}`);
}

const windowsChromeCandidates = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
];
const chromePath =
  process.env.CHROME_PATH ||
  (process.platform === "win32"
    ? windowsChromeCandidates.find((candidate) => existsSync(candidate))
    : undefined);

let chrome;
try {
  await waitForServer();
  for (let warmup = 0; warmup < 3; warmup += 1) {
    const response = await fetch(baseUrl);
    if (!response.ok) throw new Error(`El warm-up devolvió HTTP ${response.status}.`);
  }
  chrome = await launch({
    chromePath,
    chromeFlags: ["--headless=new", "--no-sandbox", "--disable-gpu"],
  });
  const result = await lighthouse(baseUrl, {
    port: chrome.port,
    logLevel: "error",
    output: "json",
    onlyCategories: ["performance", "accessibility", "best-practices", "seo"],
  });
  if (!result) throw new Error("Lighthouse no devolvió un reporte.");
  if (process.env.LIGHTHOUSE_DEBUG_REPORT === "true") {
    const reportDirectory = path.join(workspace, "test-results");
    await mkdir(reportDirectory, { recursive: true });
    await writeFile(
      path.join(reportDirectory, "lighthouse-report.json"),
      JSON.stringify(result.lhr, null, 2),
    );
  }

  const thresholds = {
    performance: 0.9,
    accessibility: 0.95,
    "best-practices": 0.95,
    seo: 0.95,
  };
  const summary = Object.entries(thresholds).map(([category, minimum]) => {
    const score = result.lhr.categories[category]?.score ?? 0;
    return {
      categoría: category,
      puntuación: (score * 100).toFixed(0),
      objetivo: `≥ ${(minimum * 100).toFixed(0)}`,
      resultado: score >= minimum ? "PASÓ" : "FALLÓ",
    };
  });

  console.table(summary);
  if (summary.some((entry) => entry.resultado === "FALLÓ")) {
    const metricIds = [
      "first-contentful-paint",
      "largest-contentful-paint",
      "total-blocking-time",
      "cumulative-layout-shift",
      "speed-index",
    ];
    console.table(
      metricIds.map((id) => ({
        métrica: result.lhr.audits[id]?.title ?? id,
        valor: result.lhr.audits[id]?.displayValue ?? "sin dato",
        puntuación: ((result.lhr.audits[id]?.score ?? 0) * 100).toFixed(0),
      })),
    );
    console.table(
      Object.values(result.lhr.audits)
        .filter(
          (audit) =>
            audit.scoreDisplayMode === "numeric" &&
            audit.score !== null &&
            audit.score < 0.9 &&
            (audit.details?.overallSavingsMs || audit.details?.overallSavingsBytes),
        )
        .sort(
          (left, right) =>
            (right.details?.overallSavingsMs ?? 0) - (left.details?.overallSavingsMs ?? 0),
        )
        .slice(0, 8)
        .map((audit) => ({
          oportunidad: audit.title,
          ahorroMs: Math.round(audit.details?.overallSavingsMs ?? 0),
          ahorroBytes: Math.round(audit.details?.overallSavingsBytes ?? 0),
        })),
    );
    process.exitCode = 1;
  }
} finally {
  try {
    await chrome?.kill();
  } catch {
    // Chrome puede tardar en liberar su perfil temporal en Windows.
  }
  if (server.exitCode === null) {
    server.kill("SIGTERM");
    await Promise.race([
      once(server, "exit"),
      new Promise((resolve) => setTimeout(resolve, 5_000)),
    ]);
  }
}
