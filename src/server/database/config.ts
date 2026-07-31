import "server-only";

import { z } from "zod";

export const DATABASE_CONNECTION_LIMIT = 8 as const;

const mysqlProtocolSchema = z.enum(["mysql:", "mariadb:"]);

export interface DatabaseConnectionConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
  connectionLimit: typeof DATABASE_CONNECTION_LIMIT;
  ssl: boolean;
}

export function databaseConfigFromUrl(connectionUrl: string): DatabaseConnectionConfig {
  let parsed: URL;
  try {
    parsed = new URL(connectionUrl);
  } catch {
    throw new Error("DATABASE_URL no contiene una URL MySQL/MariaDB válida.");
  }

  mysqlProtocolSchema.parse(parsed.protocol);
  const database = decodeURIComponent(parsed.pathname.replace(/^\/+/, ""));
  if (!parsed.hostname || !parsed.username || !database) {
    throw new Error("DATABASE_URL debe incluir host, usuario y nombre de base de datos.");
  }

  const port = parsed.port === "" ? 3306 : Number(parsed.port);
  if (!Number.isInteger(port) || port < 1 || port > 65_535) {
    throw new Error("DATABASE_URL contiene un puerto inválido.");
  }

  return {
    host: parsed.hostname,
    port,
    user: decodeURIComponent(parsed.username),
    password: decodeURIComponent(parsed.password),
    database,
    connectionLimit: DATABASE_CONNECTION_LIMIT,
    ssl: parsed.searchParams.get("ssl") !== "false",
  };
}

export function databaseConfigFromEnvironment(
  environment: NodeJS.ProcessEnv = process.env,
): DatabaseConnectionConfig {
  const connectionUrl = environment.DATABASE_URL;
  if (!connectionUrl) {
    throw new Error("Falta DATABASE_URL en el entorno del servidor.");
  }
  const config = databaseConfigFromUrl(connectionUrl);
  if (environment.NODE_ENV === "production" && !config.ssl) {
    throw new Error("La conexión MySQL de producción debe usar TLS.");
  }
  return config;
}
