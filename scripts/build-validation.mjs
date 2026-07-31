import { spawn } from "node:child_process";
import { once } from "node:events";
import path from "node:path";
import { fileURLToPath } from "node:url";

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const validationEnvironment = {
  ...process.env,
  NEXT_PUBLIC_SITE_URL: "http://127.0.0.1:3000",
  CATALOG_ALLOW_DEMO: "true",
  CATALOG_DEMO_SIZE: "",
  DATABASE_URL: "",
  OPENAI_API_KEY: "",
};
const build = spawn(
  process.execPath,
  [path.join(workspace, "node_modules/next/dist/bin/next"), "build"],
  {
    cwd: workspace,
    env: validationEnvironment,
    stdio: "inherit",
    windowsHide: true,
  },
);

const [exitCode, signal] = await once(build, "exit");
if (signal || exitCode !== 0) {
  process.exitCode = Number(exitCode) || 1;
}
