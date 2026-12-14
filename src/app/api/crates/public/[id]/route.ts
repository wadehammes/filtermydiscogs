import { type NextRequest, NextResponse } from "next/server";
import { CRATE_DETAIL_ALL_MAX } from "src/constants/crate";
import {
  getPaginationParams,
  logSanitizedApiRouteFailure,
} from "src/lib/api-helpers";
import { getOptionalVerifiedUserFromRequest } from "src/lib/auth-request";
import { isValidCrateId } from "src/lib/crate-id";
import {
  getIpRateLimitResponse,
  PUBLIC_CRATE_RATE_LIMIT_CONFIG,
} from "src/lib/ip-rate-limit";
import { loadPublicCrate } from "src/lib/public-crate-load.server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const rateLimitResponse = getIpRateLimitResponse(
    request,
    PUBLIC_CRATE_RATE_LIMIT_CONFIG,
  );

  if (rateLimitResponse) {
    return rateLimitResponse;
  }

  try {
    const { id } = await params;

    if (!isValidCrateId(id)) {
      return NextResponse.json({ error: "Invalid crate id" }, { status: 400 });
    }

    const { skip, take, page, pageSize, all } = getPaginationParams(request, {
      allMaxTake: CRATE_DETAIL_ALL_MAX,
    });

    const viewer = await getOptionalVerifiedUserFromRequest(request);

    const payload = await loadPublicCrate(id, {
      pagination: {
        skip,
        take,
        page,
        pageSize,
        all,
      },
      viewer,
    });

    if (!payload) {
      return NextResponse.json(
        { error: "Crate not found or is private" },
        { status: 404 },
      );
    }

    return NextResponse.json(payload, {
      headers: {
        "Cache-Control": "public, max-age=300, stale-while-revalidate=600",
      },
    });
  } catch (error) {
    const sanitized = logSanitizedApiRouteFailure(
      "/api/crates/public/[id]",
      error,
      "Error fetching public crate:",
    );
    return NextResponse.json(
      { error: sanitized.message },
      { status: sanitized.status },
    );
  }
}
