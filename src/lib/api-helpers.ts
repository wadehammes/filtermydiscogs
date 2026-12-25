import type { NextRequest, NextResponse } from "next/server";
import {
  getReadOnlyVerifiedUserFromRequest,
  getVerifiedUserFromRequest,
  type VerifiedDiscogsUser,
} from "src/lib/auth-request";
import {
  databaseConnectionErrorSanitized,
  isDatabaseConnectionErrorMessage,
  isTransientNodeConnectionError,
} from "src/lib/databaseConnectionErrorMessage";
import { sanitizePrismaKnownRequestError } from "src/lib/prismaKnownRequestError.server";
import { privateRouteJson } from "src/lib/private-route-response";
import { getPublicCrateMetadataForPage } from "src/lib/public-crate.server";
import { rethrowNextInternalError } from "src/lib/rethrowNextInternalError";
import { getErrorHttpStatus } from "src/lib/sentry/getErrorHttpStatus";
import { logApiRouteFailure } from "src/lib/sentry/logApiRouteFailure";
import { reportApiRouteFailure } from "src/lib/sentry/reportApiRouteFailure";
import { auditLog } from "./db-audit";
import { checkRateLimit } from "./rate-limit";

export { rethrowNextInternalError } from "src/lib/rethrowNextInternalError";
export type { VerifiedDiscogsUser };

export const logSanitizedApiRouteFailure = (
  route: string,
  error: unknown,
  logMessage?: string,
) => {
  rethrowNextInternalError(error);
  const sanitized = sanitizeError(error);
  logApiRouteFailure(route, error, logMessage, { status: sanitized.status });
  return sanitized;
};

export const createErrorResponse = (
  error: unknown,
  options?: { route?: string },
): NextResponse => {
  rethrowNextInternalError(error);
  const sanitized = sanitizeError(error);

  reportApiRouteFailure(options?.route ?? "api", error, {
    status: sanitized.status,
    ...(sanitized.code ? { extra: { code: sanitized.code } } : {}),
  });

  return privateRouteJson(
    { error: sanitized.message },
    { status: sanitized.status },
  );
};

export const sanitizeError = (
  error: unknown,
): {
  message: string;
  code?: string;
  status: number;
} => {
  const prismaSanitized = sanitizePrismaKnownRequestError(error);
  if (prismaSanitized) {
    return prismaSanitized;
  }

  if (error && typeof error === "object" && "code" in error) {
    if (isTransientNodeConnectionError(error)) {
      return databaseConnectionErrorSanitized();
    }
  }

  let errorMessage = "An error occurred";
  if (error instanceof Error) {
    errorMessage = error.message;
  } else if (
    typeof error === "object" &&
    error !== null &&
    "message" in error
  ) {
    errorMessage = String(error.message);
  }

  // Sanitize error messages - remove sensitive information
  const sanitized = errorMessage
    .replace(/DATABASE_URL[^;]*/gi, "DATABASE_URL=***")
    .replace(/password[=:][^\s]*/gi, "password=***")
    .replace(/connection string[^;]*/gi, "connection string=***");

  // Check for connection/resource errors
  if (isDatabaseConnectionErrorMessage(sanitized)) {
    return databaseConnectionErrorSanitized();
  }

  // Check for Prisma initialization errors
  if (
    sanitized.includes("Prisma Client") ||
    sanitized.includes("Cannot find module '@prisma/orm-postgres'")
  ) {
    return {
      message: "Database not initialized",
      code: "DB_NOT_INITIALIZED",
      status: 503,
    };
  }

  const structuredStatus = getErrorHttpStatus(error);
  if (structuredStatus !== undefined) {
    const structuredMessage =
      error instanceof Error ? error.message : errorMessage;
    return {
      message: structuredMessage,
      status: structuredStatus,
    };
  }

  const isProduction = process.env.NODE_ENV === "production";

  return {
    message: isProduction ? "An unexpected error occurred" : sanitized,
    status: 500,
  };
};

/**
 * Resolve the authenticated user from verified OAuth tokens.
 */
export const getVerifiedUserFromRequestWithRateLimit = async (
  request: NextRequest,
  isWriteOperation = false,
): Promise<
  | { user: VerifiedDiscogsUser; error?: never }
  | { user?: never; error: NextResponse }
> => {
  const verified = await getVerifiedUserFromRequest(request);
  if ("error" in verified) {
    return verified;
  }

  const rateLimitError = checkRateLimitWithResponse(
    verified.user.userId,
    isWriteOperation,
  );
  if (rateLimitError) {
    return { error: rateLimitError };
  }

  return verified;
};

export const getReadOnlyVerifiedUserFromRequestWithRateLimit = async (
  request: NextRequest,
): Promise<
  | { user: VerifiedDiscogsUser; error?: never }
  | { user?: never; error: NextResponse }
> => {
  const verified = await getReadOnlyVerifiedUserFromRequest(request);
  if ("error" in verified) {
    return verified;
  }

  const rateLimitError = checkRateLimitWithResponse(
    verified.user.userId,
    false,
  );
  if (rateLimitError) {
    return { error: rateLimitError };
  }

  return verified;
};

/**
 * Check rate limit and return error response if exceeded
 */
export const checkRateLimitWithResponse = (
  userId: number,
  isWriteOperation = false,
): NextResponse | null => {
  const rateLimit = checkRateLimit(userId, isWriteOperation);

  if (!rateLimit.allowed) {
    return privateRouteJson(
      {
        error: "Rate limit exceeded",
        details: `Too many requests. Please try again after ${new Date(rateLimit.resetAt).toISOString()}`,
        retryAfter: Math.ceil(
          (rateLimit.resetAt.getTime() - Date.now()) / 1000,
        ),
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(
            Math.ceil((rateLimit.resetAt.getTime() - Date.now()) / 1000),
          ),
          "X-RateLimit-Limit": String(
            isWriteOperation
              ? Number.parseInt(
                  process.env.DB_RATE_LIMIT_MAX_WRITES || "60",
                  10,
                )
              : Number.parseInt(process.env.DB_RATE_LIMIT_MAX || "100", 10),
          ),
          "X-RateLimit-Remaining": "0",
          "X-RateLimit-Reset": rateLimit.resetAt.toISOString(),
        },
      },
    );
  }

  return null;
};

/**
 * Parse pagination parameters from request
 */
export const wantsAllResults = (request: NextRequest): boolean => {
  return request.nextUrl.searchParams.get("all") === "true";
};

export const getPaginationParams = (
  request: NextRequest,
  options?: { allMaxTake?: number },
): {
  skip: number;
  take: number;
  page: number;
  pageSize: number;
  all: boolean;
} => {
  if (wantsAllResults(request)) {
    const take = options?.allMaxTake ?? 500;

    return {
      skip: 0,
      take,
      page: 1,
      pageSize: take,
      all: true,
    };
  }

  const searchParams = request.nextUrl.searchParams;
  const page = Math.max(
    1,
    Number.parseInt(searchParams.get("page") || "1", 10),
  );
  const pageSize = Math.min(
    100,
    Math.max(1, Number.parseInt(searchParams.get("pageSize") || "50", 10)),
  );

  return {
    skip: (page - 1) * pageSize,
    take: pageSize,
    page,
    pageSize,
    all: false,
  };
};

/**
 * Create paginated response
 */
export const createPaginatedResponse = <T>(
  data: T[],
  total: number,
  page: number,
  pageSize: number,
) => {
  const totalPages = Math.ceil(total / pageSize);

  return privateRouteJson({
    data,
    pagination: {
      page,
      pageSize,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  });
};

/**
 * Audit log wrapper for database operations
 */
export const auditDatabaseOperation = (
  userId: number | null,
  model: string,
  action: "create" | "update" | "delete" | "bulk_delete",
  recordId?: string,
  metadata?: Record<string, unknown>,
): void => {
  auditLog(
    userId,
    `${action.toUpperCase()} ${model}`,
    model,
    action,
    recordId,
    metadata,
  );
};

/**
 * Fetch public crate data for server-side use (e.g., in generateMetadata)
 * Uses internal API route
 */
export const fetchPublicCrateMetadata = async (
  crateId: string,
): Promise<{
  crate: { name: string; username: string | null };
  pagination: { total: number };
} | null> => {
  return getPublicCrateMetadataForPage(crateId);
};
