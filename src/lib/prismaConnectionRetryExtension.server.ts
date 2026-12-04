import "server-only";

import type { PrismaClient } from "@prisma/client";
import { isTransientDatabaseConnectionFailure } from "src/lib/databaseConnectionErrorMessage";

export const PRISMA_CONNECTION_RETRY_MAX_ATTEMPTS = 2;

export const withPrismaConnectionRetry = async <T>(
  work: () => Promise<T>,
): Promise<T> => {
  const attemptWork = async (attemptIndex: number): Promise<T> => {
    try {
      return await work();
    } catch (error) {
      if (
        attemptIndex >= PRISMA_CONNECTION_RETRY_MAX_ATTEMPTS - 1 ||
        !isTransientDatabaseConnectionFailure(error)
      ) {
        throw error;
      }

      return attemptWork(attemptIndex + 1);
    }
  };

  return attemptWork(0);
};

export const extendPrismaClientWithConnectionRetry = (
  client: PrismaClient,
): PrismaClient =>
  client.$extends({
    query: {
      $allModels: {
        $allOperations: async ({ args, query }) =>
          withPrismaConnectionRetry(() => query(args)),
      },
    },
  }) as unknown as PrismaClient;
