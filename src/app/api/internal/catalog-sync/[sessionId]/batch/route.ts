import { parseCatalogBatch } from "../../../../../../features/catalog/domain/catalog-schema";
import { receiveCatalogBatch } from "../../../../../../server/sync/catalog-sync-service";
import {
  assertValidSyncSessionId,
  parseSyncJson,
  readAuthenticatedSyncBody,
  syncRouteResponse,
} from "../../../../../../server/sync/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ sessionId: string }>;
}

export async function POST(request: Request, context: RouteContext): Promise<Response> {
  return syncRouteResponse(async () => {
    const { sessionId } = await context.params;
    assertValidSyncSessionId(sessionId);
    const rawBody = await readAuthenticatedSyncBody(request);
    const batch = parseCatalogBatch(parseSyncJson(rawBody));
    return receiveCatalogBatch(sessionId, batch);
  });
}
