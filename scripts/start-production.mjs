import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { assertProductionEnvironment } from "../src/config/production-environment.ts";

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

try {
  assertProductionEnvironment(process.env);
} catch (error) {
  console.error(error instanceof Error ? error.message : "Configuración de producción inválida.");
  process.exit(1);
}

const server = spawn(
  process.execPath,
  [path.join(workspace, "node_modules/next/dist/bin/next"), "start", ...process.argv.slice(2)],
  {
    cwd: workspace,
    env: process.env,
    stdio: "inherit",
    windowsHide: true,
  },
);

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    if (server.exitCode === null) server.kill(signal);
  });
}

server.on("error", (error) => {
  console.error(`No se pudo iniciar Next.js: ${error.message}`);
  process.exitCode = 1;
});
server.on("exit", (code, signal) => {
  process.exitCode = signal ? 1 : (code ?? 1);
});
