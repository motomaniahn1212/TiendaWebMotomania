import { catalogSyncStartSchema } from "../../../../../features/catalog/domain/catalog-schema";
import {
  parseSyncJson,
  readAuthenticatedSyncBody,
  syncRouteResponse,
} from "../../../../../server/sync/http";
import { startCatalogSync } from "../../../../../server/sync/catalog-sync-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  return syncRouteResponse(async () => {
    const rawBody = await readAuthenticatedSyncBody(request);
    const input = catalogSyncStartSchema.parse(parseSyncJson(rawBody));
    return startCatalogSync(input);
  });
}
