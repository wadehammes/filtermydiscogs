import type { NextRequest } from "next/server";
import { verifyAdminFromRequest } from "src/lib/admin-helpers";
import { createErrorResponse } from "src/lib/api-helpers";
import { verifyCronSecretFromRequest } from "src/lib/cron-auth";
import { fetchMorningBriefPulse } from "src/lib/morning-brief-pulse.server";
import { privateRouteJson } from "src/lib/private-route-response";
import { rethrowNextInternalError } from "src/lib/rethrowNextInternalError";

const bearerPrefix = "Bearer ";

const isAuthorized = (request: NextRequest): Promise<boolean> => {
  if (verifyCronSecretFromRequest(request)) {
    return Promise.resolve(true);
  }

  const authorization = request.headers.get("authorization");

  if (authorization?.startsWith(bearerPrefix)) {
    return Promise.resolve(false);
  }

  return verifyAdminFromRequest(request);
};

export const GET = async (request: NextRequest) => {
  try {
    const authorized = await isAuthorized(request);

    if (!authorized) {
      return privateRouteJson({ error: "Forbidden" }, { status: 403 });
    }

    const pulse = await fetchMorningBriefPulse();

    return privateRouteJson(pulse);
  } catch (error) {
    rethrowNextInternalError(error);
    return createErrorResponse(error, {
      route: "/api/cron/morning-brief-pulse",
    });
  }
};
