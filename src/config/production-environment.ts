type ProductionEnvironment = Partial<
  Record<
    | "CATALOG_ALLOW_DEMO"
    | "DATABASE_URL"
    | "NEXT_PUBLIC_SITE_URL"
    | "CATALOG_SYNC_SECRET"
    | "CATALOG_FULL_SYNC_MIN_PRODUCTS"
    | "CATALOG_FULL_SYNC_MAX_DROP_PERCENT"
    | "TRUSTED_PROXY_HOPS"
    | "OPENAI_API_KEY"
    | "ASSISTANT_SAFETY_SALT",
    string | undefined
  >
>;

function byteLength(value: string): number {
  return new TextEncoder().encode(value).byteLength;
}

function validateSiteUrl(value: string | undefined, allowDemo: boolean, errors: string[]): void {
  if (!value) {
    errors.push("Falta NEXT_PUBLIC_SITE_URL.");
    return;
  }
  try {
    const url = new URL(value);
    if (!allowDemo && url.protocol !== "https:") {
      errors.push("NEXT_PUBLIC_SITE_URL debe usar HTTPS en producción.");
    }
    if (!allowDemo && (url.hostname === "localhost" || url.hostname === "127.0.0.1")) {
      errors.push("NEXT_PUBLIC_SITE_URL no puede apuntar a localhost en producción.");
    }
    if (url.username || url.password) {
      errors.push("NEXT_PUBLIC_SITE_URL no debe contener credenciales.");
    }
  } catch {
    errors.push("NEXT_PUBLIC_SITE_URL no contiene una URL válida.");
  }
}

function isLoopbackSiteUrl(value: string | undefined): boolean {
  if (!value) return false;
  try {
    const hostname = new URL(value).hostname;
    return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";
  } catch {
    return false;
  }
}

export function isLocalDemoCatalogAllowed(environment: ProductionEnvironment): boolean {
  return (
    environment.CATALOG_ALLOW_DEMO === "true" && isLoopbackSiteUrl(environment.NEXT_PUBLIC_SITE_URL)
  );
}

function validateDatabaseUrl(value: string | undefined, errors: string[]): void {
  if (!value) {
    errors.push("Falta DATABASE_URL para el catálogo público.");
    return;
  }
  try {
    const url = new URL(value);
    if (!["mysql:", "mariadb:"].includes(url.protocol)) {
      errors.push("DATABASE_URL debe usar MySQL o MariaDB.");
    }
    if (!url.hostname || !url.username || !url.pathname.replace(/^\/+/, "")) {
      errors.push("DATABASE_URL debe incluir host, usuario y base de datos.");
    }
    if (url.searchParams.get("ssl") === "false") {
      errors.push("DATABASE_URL debe habilitar TLS en producción.");
    }
  } catch {
    errors.push("DATABASE_URL no contiene una URL válida.");
  }
}

function requireSecret(
  value: string | undefined,
  name: string,
  errors: string[],
  minimumBytes = 32,
): void {
  if (!value || byteLength(value) < minimumBytes) {
    errors.push(`${name} debe contener al menos ${minimumBytes} bytes.`);
  }
}

function requireIntegerInRange(
  value: string | undefined,
  name: string,
  minimum: number,
  maximum: number,
  errors: string[],
): void {
  if (!value || !/^\d+$/.test(value)) {
    errors.push(`${name} debe ser un entero entre ${minimum} y ${maximum}.`);
    return;
  }
  const parsed = Number(value);
  if (parsed < minimum || parsed > maximum) {
    errors.push(`${name} debe ser un entero entre ${minimum} y ${maximum}.`);
  }
}

export function validateProductionEnvironment(environment: ProductionEnvironment): string[] {
  const demoRequested = environment.CATALOG_ALLOW_DEMO === "true";
  const allowDemo = isLocalDemoCatalogAllowed(environment);
  const errors: string[] = [];

  if (demoRequested && !allowDemo) {
    errors.push("CATALOG_ALLOW_DEMO solo se permite en CI o con una URL local.");
  }
  validateSiteUrl(environment.NEXT_PUBLIC_SITE_URL, allowDemo, errors);
  if (allowDemo) return errors;

  validateDatabaseUrl(environment.DATABASE_URL, errors);
  requireSecret(environment.CATALOG_SYNC_SECRET, "CATALOG_SYNC_SECRET", errors);
  requireIntegerInRange(
    environment.CATALOG_FULL_SYNC_MIN_PRODUCTS,
    "CATALOG_FULL_SYNC_MIN_PRODUCTS",
    1,
    100_000,
    errors,
  );
  requireIntegerInRange(
    environment.CATALOG_FULL_SYNC_MAX_DROP_PERCENT,
    "CATALOG_FULL_SYNC_MAX_DROP_PERCENT",
    0,
    50,
    errors,
  );
  requireIntegerInRange(environment.TRUSTED_PROXY_HOPS, "TRUSTED_PROXY_HOPS", 1, 5, errors);
  if (environment.OPENAI_API_KEY?.trim()) {
    requireSecret(environment.ASSISTANT_SAFETY_SALT, "ASSISTANT_SAFETY_SALT", errors);
  }
  return errors;
}

export function assertProductionEnvironment(environment: ProductionEnvironment): void {
  const errors = validateProductionEnvironment(environment);
  if (errors.length > 0) {
    throw new Error(`Configuración de producción inválida:\n- ${errors.join("\n- ")}`);
  }
}
