import { timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";

const bearerPrefix = "Bearer ";

const safeEqual = (left: string, right: string): boolean => {
  if (left.length !== right.length) {
    return false;
  }

  return timingSafeEqual(Buffer.from(left), Buffer.from(right));
};

export const verifyCronSecretFromRequest = (request: NextRequest): boolean => {
  const secret = process.env.CRON_SECRET;

  if (!secret) {
    return false;
  }

  const authorization = request.headers.get("authorization");

  if (authorization === null || !authorization.startsWith(bearerPrefix)) {
    return false;
  }

  const token = authorization.slice(bearerPrefix.length);

  return safeEqual(token, secret);
};
