import { NextResponse } from "next/server";
import { isLocalDemoCatalogAllowed } from "@/config/production-environment";
import { Prisma } from "@/generated/prisma/client";
import { getPrismaClient } from "@/server/database/client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const READINESS_CACHE_MS = 10_000;
let cachedReadiness: { ready: boolean; expiresAt: number } | undefined;
let readinessCheck: Promise<boolean> | undefined;

async function databaseIsReady(): Promise<boolean> {
  const now = Date.now();
  if (cachedReadiness && cachedReadiness.expiresAt > now) {
    return cachedReadiness.ready;
  }
  if (readinessCheck) return readinessCheck;

  readinessCheck = getPrismaClient()
    .$queryRaw(Prisma.sql`SELECT 1`)
    .then(() => true)
    .catch(() => false)
    .then((ready) => {
      cachedReadiness = {
        ready,
        expiresAt: Date.now() + READINESS_CACHE_MS,
      };
      return ready;
    })
    .finally(() => {
      readinessCheck = undefined;
    });
  return readinessCheck;
}

export async function GET() {
  try {
    if (process.env.DATABASE_URL) {
      if (!(await databaseIsReady())) {
        throw new Error("MySQL no respondió al chequeo de disponibilidad.");
      }
    } else if (
      !isLocalDemoCatalogAllowed({
        CATALOG_ALLOW_DEMO: process.env.CATALOG_ALLOW_DEMO,
        NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
      })
    ) {
      throw new Error("El catálogo público no está configurado.");
    }
    return NextResponse.json(
      {
        status: "ok",
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      {
        status: "unavailable",
        checkedAt: new Date().toISOString(),
      },
      {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }
}
