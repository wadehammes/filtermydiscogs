import type { NextRequest } from "next/server";
import {
  auditDatabaseOperation,
  createErrorResponse,
  getVerifiedUserFromRequestWithRateLimit,
} from "src/lib/api-helpers";
import {
  applyCrateLayoutUpdate,
  buildCrateLayoutUpdate,
} from "src/lib/crate-layout.server";
import {
  findCrateReleasesForLayout,
  findCrateSetMarkersForLayout,
  hasCrateSetMarkerDelegate,
} from "src/lib/crate-layout-query.server";
import {
  mapCrateReleaseRow,
  mapCrateSetMarkerRow,
} from "src/lib/crate-release-mapper";
import { db, orm } from "src/lib/db";
import { privateRouteJson } from "src/lib/private-route-response";
import { revalidatePublicCrateShareWhenPublic } from "src/lib/public-share-cache.server";
import { reportApiRouteFailure } from "src/lib/sentry/reportApiRouteFailure";
import { parseCrateLayoutPutRequest } from "src/lib/validation/crate.schemas";

const CRATE_LAYOUT_UNAVAILABLE_ERROR =
  "Crate layout is unavailable until the database migration is applied. Run pnpm db:migrate and restart the dev server.";

const LAYOUT_ROUTE = "/api/crates/[id]/layout";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const verified = await getVerifiedUserFromRequestWithRateLimit(
      request,
      true,
    );
    if ("error" in verified) {
      return verified.error;
    }

    const { userId: userIdNum } = verified.user;
    const { id: crateId } = await params;

    let body: unknown;
    try {
      body = await request.json();
    } catch (_error) {
      return privateRouteJson(
        { error: "Invalid request body" },
        { status: 400 },
      );
    }

    const parsedRequest = parseCrateLayoutPutRequest(body);
    if ("error" in parsedRequest) {
      return privateRouteJson({ error: parsedRequest.error }, { status: 400 });
    }

    const crate = await orm.Crates.where({ userId: userIdNum, id: crateId })
      .select("id")
      .first();

    if (!crate) {
      return privateRouteJson({ error: "Crate not found" }, { status: 404 });
    }

    if (!hasCrateSetMarkerDelegate()) {
      const layoutUnavailableError = new Error(CRATE_LAYOUT_UNAVAILABLE_ERROR);
      reportApiRouteFailure(LAYOUT_ROUTE, layoutUnavailableError, {
        status: 503,
        extra: { reason: "crate_set_marker_delegate_unavailable" },
      });
      return privateRouteJson(
        { error: CRATE_LAYOUT_UNAVAILABLE_ERROR },
        { status: 503 },
      );
    }

    const layoutWhere = {
      userId: userIdNum,
      crateId,
    };

    const [crateReleases, existingMarkers] = await Promise.all([
      orm.CrateReleases.where(layoutWhere).select("instanceId").all(),
      findCrateSetMarkersForLayout({
        where: layoutWhere,
      }),
    ]);

    const layoutUpdate = buildCrateLayoutUpdate({
      items: parsedRequest.data.items,
      crateInstanceIds: new Set(crateReleases.map((row) => row.instanceId)),
      existingMarkerIds: new Set(existingMarkers.map((row) => row.id)),
    });

    if ("error" in layoutUpdate) {
      return privateRouteJson({ error: layoutUpdate.error }, { status: 400 });
    }

    await db.transaction(async (tx) => {
      await applyCrateLayoutUpdate({
        tx,
        userId: userIdNum,
        crateId,
        update: layoutUpdate.data,
      });
    });

    const [releases, markers] = await Promise.all([
      findCrateReleasesForLayout({
        where: layoutWhere,
      }),
      findCrateSetMarkersForLayout({
        where: layoutWhere,
      }),
    ]);

    auditDatabaseOperation(userIdNum, "Crate", "update", crateId, {
      layout_item_count: parsedRequest.data.items.length,
      marker_count: markers.length,
    });

    await revalidatePublicCrateShareWhenPublic(crateId);

    return privateRouteJson({
      success: true,
      releases: releases.map(mapCrateReleaseRow),
      markers: markers.map(mapCrateSetMarkerRow),
    });
  } catch (error) {
    return createErrorResponse(error, { route: LAYOUT_ROUTE });
  }
}
