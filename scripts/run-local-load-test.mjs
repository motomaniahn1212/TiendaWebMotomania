import { spawn } from "node:child_process";
import { once } from "node:events";
import path from "node:path";
import { fileURLToPath } from "node:url";

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const serverEnvironment = {
  ...process.env,
  CATALOG_DEMO_SIZE: "5000",
  CATALOG_ALLOW_DEMO: "true",
  DATABASE_URL: "",
  OPENAI_API_KEY: "",
  NEXT_PUBLIC_SITE_URL: "http://127.0.0.1:3000",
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
      const response = await fetch("http://127.0.0.1:3000/api/health", {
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

try {
  await waitForServer();
  const loadTest = spawn(process.execPath, [path.join(workspace, "tests/load/catalog-load.mjs")], {
    cwd: workspace,
    env: serverEnvironment,
    stdio: "inherit",
    windowsHide: true,
  });
  const [exitCode] = await once(loadTest, "exit");
  if (exitCode !== 0) process.exitCode = Number(exitCode) || 1;
} finally {
  if (server.exitCode === null) {
    server.kill("SIGTERM");
    await Promise.race([
      once(server, "exit"),
      new Promise((resolve) => setTimeout(resolve, 5_000)),
    ]);
  }
}
