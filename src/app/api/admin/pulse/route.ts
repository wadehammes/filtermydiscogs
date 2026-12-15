import { type NextRequest, NextResponse } from "next/server";
import { verifyAdminFromRequest } from "src/lib/admin-helpers";
import { getAdminPulse } from "src/lib/admin-pulse.server";
import {
  createErrorResponse,
  rethrowNextInternalError,
} from "src/lib/api-helpers";

export async function GET(request: NextRequest) {
  try {
    const isAdmin = await verifyAdminFromRequest(request);

    if (!isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const pulse = await getAdminPulse();

    return NextResponse.json(pulse, {
      headers: {
        "Cache-Control": "private, no-cache, no-store, must-revalidate",
      },
    });
  } catch (error) {
    rethrowNextInternalError(error);
    return createErrorResponse(error, { route: "/api/admin/pulse" });
  }
}
