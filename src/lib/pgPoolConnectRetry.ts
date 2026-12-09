import type { PoolClient } from "pg";
import { isTransientDatabaseConnectionFailure } from "src/lib/databaseConnectionErrorMessage";

type ReleaseableClient = {
  release: PoolClient["release"];
};

type ConnectCallback = (
  error: Error | undefined,
  client: ReleaseableClient | undefined,
  done: (release?: Error | boolean) => void,
) => void;

export type RetryablePgPool = {
  connect: {
    (): Promise<ReleaseableClient>;
    (callback: ConnectCallback): void;
  };
};

const transientConnectFailureMessage = (error: unknown): string =>
  error instanceof Error ? error.message : "unknown";

export const bindTransientPgPoolConnectRetry = (
  pool: RetryablePgPool,
): void => {
  const connect = pool.connect.bind(pool) as () => Promise<ReleaseableClient>;

  const connectWithRetry = async (): Promise<ReleaseableClient> => {
    try {
      return await connect();
    } catch (error) {
      if (!isTransientDatabaseConnectionFailure(error)) {
        throw error;
      }

      console.warn(
        "[DB] Retrying pool connect after transient failure:",
        transientConnectFailureMessage(error),
      );
    }

    return connect();
  };

  pool.connect = ((callback?: ConnectCallback) => {
    const pending = connectWithRetry();

    if (callback) {
      pending.then(
        (client) => {
          callback(undefined, client, (release) => {
            client.release(release);
          });
        },
        (error: unknown) => {
          callback(
            error instanceof Error ? error : new Error(String(error)),
            undefined,
            () => {},
          );
        },
      );
      return;
    }

    return pending;
  }) as RetryablePgPool["connect"];
};
