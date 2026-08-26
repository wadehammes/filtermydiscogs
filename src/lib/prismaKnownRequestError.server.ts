import "server-only";

import {
  databaseConnectionErrorSanitized,
  isDatabaseConnectionErrorMessage,
  isPrismaConnectionErrorCode,
} from "src/lib/databaseConnectionErrorMessage";

export type SanitizedApiError = {
  message: string;
  code?: string;
  status: number;
};

export type PrismaClientKnownRequestErrorLike = {
  name: "PrismaClientKnownRequestError";
  code: string;
  message: string;
};

export const isPrismaClientKnownRequestError = (
  error: unknown,
): error is PrismaClientKnownRequestErrorLike =>
  typeof error === "object" &&
  error !== null &&
  (error as { name?: string }).name === "PrismaClientKnownRequestError" &&
  typeof (error as { code?: unknown }).code === "string" &&
  typeof (error as { message?: unknown }).message === "string";

export const sanitizePrismaKnownRequestError = (
  error: unknown,
): SanitizedApiError | null => {
  if (!isPrismaClientKnownRequestError(error)) {
    return null;
  }

  if (
    isPrismaConnectionErrorCode(error.code) ||
    isDatabaseConnectionErrorMessage(error.message)
  ) {
    return databaseConnectionErrorSanitized();
  }

  if (error.code === "P2025") {
    return {
      message: "Record not found",
      code: "NOT_FOUND",
      status: 404,
    };
  }

  if (error.code === "P2002") {
    return {
      message: "Duplicate entry",
      code: "DUPLICATE_ENTRY",
      status: 409,
    };
  }

  return null;
};
