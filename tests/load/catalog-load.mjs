import { performance } from "node:perf_hooks";

const DEFAULTS = Object.freeze({
  baseUrl: "http://127.0.0.1:3000",
  cachedPagePath: "/",
  searchPath: "/productos?q=casco&pagina=1",
  pageRequests: 100,
  pageConcurrency: 100,
  searchRequests: 30,
  searchConcurrency: 30,
  warmups: 3,
  timeoutMs: 10_000,
  maximumErrorRate: 0.01,
  maximumPageP95Ms: 800,
  maximumSearchP95Ms: 1_500,
});

function positiveInteger(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined) return fallback;
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new Error(`${name} debe ser un entero positivo.`);
  }
  return parsed;
}

function nonNegativeInteger(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined) return fallback;
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed < 0) {
    throw new Error(`${name} debe ser un entero no negativo.`);
  }
  return parsed;
}

function positiveNumber(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined) return fallback;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error(`${name} debe ser un número positivo.`);
  }
  return parsed;
}

const configuration = Object.freeze({
  baseUrl: process.env.LOAD_BASE_URL ?? DEFAULTS.baseUrl,
  cachedPagePath: process.env.LOAD_PAGE_PATH ?? DEFAULTS.cachedPagePath,
  searchPath: process.env.LOAD_SEARCH_PATH ?? DEFAULTS.searchPath,
  pageRequests: positiveInteger("LOAD_PAGE_REQUESTS", DEFAULTS.pageRequests),
  pageConcurrency: positiveInteger("LOAD_PAGE_CONCURRENCY", DEFAULTS.pageConcurrency),
  searchRequests: positiveInteger("LOAD_SEARCH_REQUESTS", DEFAULTS.searchRequests),
  searchConcurrency: positiveInteger("LOAD_SEARCH_CONCURRENCY", DEFAULTS.searchConcurrency),
  warmups: nonNegativeInteger("LOAD_WARMUPS", DEFAULTS.warmups),
  timeoutMs: positiveInteger("LOAD_TIMEOUT_MS", DEFAULTS.timeoutMs),
  maximumErrorRate: positiveNumber("LOAD_MAX_ERROR_RATE", DEFAULTS.maximumErrorRate),
  maximumPageP95Ms: positiveNumber("LOAD_PAGE_P95_MS", DEFAULTS.maximumPageP95Ms),
  maximumSearchP95Ms: positiveNumber("LOAD_SEARCH_P95_MS", DEFAULTS.maximumSearchP95Ms),
});

const baseUrl = new URL(configuration.baseUrl);
const isLoopback = new Set(["127.0.0.1", "localhost", "::1"]).has(baseUrl.hostname);

if (!isLoopback && process.env.LOAD_ALLOW_REMOTE !== "true") {
  throw new Error(
    "La prueba de carga solo apunta a localhost por defecto. " +
      "Para un entorno autorizado, definí LOAD_ALLOW_REMOTE=true de forma explícita.",
  );
}

if (
  configuration.pageRequests < 100 ||
  configuration.searchRequests < 30 ||
  configuration.pageConcurrency < 100 ||
  configuration.searchConcurrency < 30
) {
  throw new Error("La validación mínima exige 100 páginas y 30 búsquedas concurrentes.");
}

function target(path) {
  return new URL(path, baseUrl).toString();
}

async function timedRequest(path, expectedContentType) {
  const startedAt = performance.now();
  try {
    const response = await fetch(target(path), {
      headers: {
        accept: expectedContentType,
        "user-agent": "motomania-controlled-load-test/1.0",
      },
      redirect: "error",
      signal: AbortSignal.timeout(configuration.timeoutMs),
    });
    const body = await response.arrayBuffer();
    const contentType = response.headers.get("content-type") ?? "";
    const valid =
      response.ok && body.byteLength > 0 && contentType.toLowerCase().includes(expectedContentType);

    return {
      ok: valid,
      status: response.status,
      durationMs: performance.now() - startedAt,
      error: valid ? null : `status=${response.status}, content-type=${contentType || "ausente"}`,
    };
  } catch (error) {
    return {
      ok: false,
      status: 0,
      durationMs: performance.now() - startedAt,
      error: error instanceof Error ? error.name : "request_failed",
    };
  }
}

async function warmCaches() {
  for (let index = 0; index < configuration.warmups; index += 1) {
    const [page, search] = await Promise.all([
      timedRequest(configuration.cachedPagePath, "text/html"),
      timedRequest(configuration.searchPath, "text/html"),
    ]);
    if (!page.ok || !search.ok) {
      throw new Error(
        `Warm-up falló (página: ${page.error ?? page.status}; búsqueda: ${
          search.error ?? search.status
        }).`,
      );
    }
  }
}

async function runScenario({ requests, concurrency, path, contentType, gate }) {
  const results = Array(requests);
  let cursor = 0;

  const workers = Array.from({ length: Math.min(requests, concurrency) }, async () => {
    await gate;
    while (cursor < requests) {
      const index = cursor;
      cursor += 1;
      results[index] = await timedRequest(path, contentType);
    }
  });

  await Promise.all(workers);
  return results;
}

function percentile(values, percentileValue) {
  if (values.length === 0) return Number.POSITIVE_INFINITY;
  const sorted = [...values].sort((left, right) => left - right);
  const index = Math.max(0, Math.ceil((percentileValue / 100) * sorted.length) - 1);
  return sorted[index];
}

function summarize(name, results, maximumP95Ms) {
  const failed = results.filter((result) => !result.ok);
  const durations = results.map((result) => result.durationMs);
  const errorRate = failed.length / results.length;
  const p95Ms = percentile(durations, 95);

  return {
    name,
    requests: results.length,
    successes: results.length - failed.length,
    failures: failed.length,
    errorRate,
    p50Ms: percentile(durations, 50),
    p95Ms,
    maximumP95Ms,
    passed: errorRate < configuration.maximumErrorRate && p95Ms < maximumP95Ms,
    failureSamples: failed.slice(0, 3).map((result) => result.error ?? `HTTP ${result.status}`),
  };
}

await warmCaches();

let releaseGate;
const gate = new Promise((resolve) => {
  releaseGate = resolve;
});

const cachedPagesPromise = runScenario({
  requests: configuration.pageRequests,
  concurrency: configuration.pageConcurrency,
  path: configuration.cachedPagePath,
  contentType: "text/html",
  gate,
});
const searchesPromise = runScenario({
  requests: configuration.searchRequests,
  concurrency: configuration.searchConcurrency,
  path: configuration.searchPath,
  contentType: "text/html",
  gate,
});

releaseGate();
const [cachedPageResults, searchResults] = await Promise.all([cachedPagesPromise, searchesPromise]);

const report = {
  generatedAt: new Date().toISOString(),
  target: isLoopback ? "localhost" : "authorized-remote-environment",
  thresholds: {
    errorRate: `< ${configuration.maximumErrorRate * 100}%`,
    cachedPageP95Ms: `< ${configuration.maximumPageP95Ms}`,
    searchP95Ms: `< ${configuration.maximumSearchP95Ms}`,
  },
  scenarios: [
    summarize("cached-pages", cachedPageResults, configuration.maximumPageP95Ms),
    summarize("catalog-search", searchResults, configuration.maximumSearchP95Ms),
  ],
};

console.table(
  report.scenarios.map((scenario) => ({
    escenario: scenario.name,
    solicitudes: scenario.requests,
    errores: scenario.failures,
    "error %": (scenario.errorRate * 100).toFixed(2),
    "p50 ms": scenario.p50Ms.toFixed(1),
    "p95 ms": scenario.p95Ms.toFixed(1),
    umbral: `< ${scenario.maximumP95Ms} ms`,
    resultado: scenario.passed ? "PASÓ" : "FALLÓ",
  })),
);
console.log(JSON.stringify(report, null, 2));

if (report.scenarios.some((scenario) => !scenario.passed)) {
  process.exitCode = 1;
}
