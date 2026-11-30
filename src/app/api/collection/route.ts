import { type NextRequest, NextResponse } from "next/server";
import { COLLECTION_PAGE_SIZE } from "src/constants/collection";
import { DISCOGS_THROTTLE_CALLERS } from "src/constants/discogsThrottleCaller.constants";
import { requireReadOnlyDiscogsUser } from "src/lib/auth-request";
import { buildDiscogsProxyErrorPayload } from "src/lib/discogs-api-error";
import { runWithDiscogsThrottleCaller } from "src/lib/discogs-throttle-caller";
import { isValidDiscogsUsername } from "src/lib/discogs-username";
import { rethrowNextInternalError } from "src/lib/rethrowNextInternalError";
import { discogsOAuthService } from "src/services/discogs-oauth.service";

const VALID_SORT_VALUES = [
  "added",
  "artist",
  "label",
  "title",
  "format",
  "rating",
  "year",
] as const;

const VALID_SORT_ORDERS = ["asc", "desc"] as const;

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const username = searchParams.get("username");
    const pageParam = searchParams.get("page");
    const perPageParam = searchParams.get("per_page");
    const sort = searchParams.get("sort") || "added";
    const sortOrder = searchParams.get("sort_order") || "desc";

    if (!username) {
      return NextResponse.json(
        { error: "Username is required" },
        { status: 400 },
      );
    }

    if (!isValidDiscogsUsername(username)) {
      return NextResponse.json(
        { error: "Invalid username format" },
        { status: 400 },
      );
    }

    const page = Math.max(
      1,
      Math.min(1000, Number.parseInt(pageParam || "1", 10)),
    );
    if (Number.isNaN(page) || page < 1) {
      return NextResponse.json(
        { error: "Invalid page parameter" },
        { status: 400 },
      );
    }

    const perPage = Math.max(
      1,
      Math.min(
        COLLECTION_PAGE_SIZE,
        Number.parseInt(perPageParam || String(COLLECTION_PAGE_SIZE), 10),
      ),
    );
    if (Number.isNaN(perPage) || perPage < 1) {
      return NextResponse.json(
        {
          error: `Invalid per_page parameter (must be 1-${COLLECTION_PAGE_SIZE})`,
        },
        { status: 400 },
      );
    }

    if (
      !VALID_SORT_VALUES.includes(sort as (typeof VALID_SORT_VALUES)[number])
    ) {
      return NextResponse.json(
        {
          error: `Invalid sort parameter. Must be one of: ${VALID_SORT_VALUES.join(", ")}`,
        },
        { status: 400 },
      );
    }

    if (
      !VALID_SORT_ORDERS.includes(
        sortOrder as (typeof VALID_SORT_ORDERS)[number],
      )
    ) {
      return NextResponse.json(
        { error: "Invalid sort_order parameter. Must be 'asc' or 'desc'" },
        { status: 400 },
      );
    }
    const session = await requireReadOnlyDiscogsUser(request, username);
    if ("error" in session) {
      return session.error;
    }

    const collection = await runWithDiscogsThrottleCaller(
      DISCOGS_THROTTLE_CALLERS.apiCollection,
      () =>
        discogsOAuthService.getCollection(
          session.user.username,
          session.accessToken,
          session.accessTokenSecret,
          page,
          perPage,
          sort,
          sortOrder,
        ),
    );

    return NextResponse.json(collection, {
      headers: {
        "Cache-Control": "private, max-age=300, stale-while-revalidate=600",
        Vary: "Cookie",
      },
    });
  } catch (error) {
    rethrowNextInternalError(error);
    const { body, status, rateLimitInit } = buildDiscogsProxyErrorPayload({
      error,
      fallbackMessage: "Failed to fetch collection",
    });

    return NextResponse.json(body, {
      status,
      ...(rateLimitInit ?? {}),
    });
  }
}
