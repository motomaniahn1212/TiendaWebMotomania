import "server-only";

import { PrismaMariaDb } from "@prisma/adapter-mariadb";

import { PrismaClient } from "../../generated/prisma/client";
import { databaseConfigFromEnvironment } from "./config";

type PrismaGlobal = typeof globalThis & {
  __motomaniaPrisma?: PrismaClient;
};

const prismaGlobal = globalThis as PrismaGlobal;

function createPrismaClient(): PrismaClient {
  const config = databaseConfigFromEnvironment();
  const adapter = new PrismaMariaDb({
    host: config.host,
    port: config.port,
    user: config.user,
    password: config.password,
    database: config.database,
    connectionLimit: config.connectionLimit,
    acquireTimeout: 5_000,
    connectTimeout: 5_000,
    socketTimeout: 5_000,
    ssl: config.ssl,
  });

  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : [],
  });
}

export function getPrismaClient(): PrismaClient {
  if (!prismaGlobal.__motomaniaPrisma) {
    prismaGlobal.__motomaniaPrisma = createPrismaClient();
  }
  return prismaGlobal.__motomaniaPrisma;
}

export async function disconnectPrismaClient(): Promise<void> {
  const client = prismaGlobal.__motomaniaPrisma;
  if (!client) {
    return;
  }
  await client.$disconnect();
  delete prismaGlobal.__motomaniaPrisma;
}
