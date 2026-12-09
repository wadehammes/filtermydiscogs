import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import {
  bindTransientPgPoolConnectRetry,
  type RetryablePgPool,
} from "src/lib/pgPoolConnectRetry";

const client = () => ({
  release: jest.fn(),
});

const retryPool = (
  connect: jest.Mock<() => Promise<ReturnType<typeof client>>>,
): RetryablePgPool => ({
  connect,
});

describe("bindTransientPgPoolConnectRetry", () => {
  beforeEach(() => {
    jest.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("returns the client when the first checkout succeeds", async () => {
    const connected = client();
    const connect = jest.fn(async () => connected);
    const pool = retryPool(connect);

    bindTransientPgPoolConnectRetry(pool);

    await expect(pool.connect()).resolves.toBe(connected);
    expect(connect).toHaveBeenCalledTimes(1);
    expect(console.warn).not.toHaveBeenCalled();
  });

  it("retries once when pg pool hits connectionTimeoutMillis", async () => {
    const connected = client();
    const connect = jest.fn(async () => connected);
    connect.mockRejectedValueOnce(
      new Error("timeout exceeded when trying to connect"),
    );
    const pool = retryPool(connect);

    bindTransientPgPoolConnectRetry(pool);

    await expect(pool.connect()).resolves.toBe(connected);
    expect(connect).toHaveBeenCalledTimes(2);
    expect(console.warn).toHaveBeenCalledWith(
      "[DB] Retrying pool connect after transient failure:",
      "timeout exceeded when trying to connect",
    );
  });

  it("retries once when checkout fails with a transient connection error", async () => {
    const connected = client();
    const connect = jest.fn(async () => connected);
    connect.mockRejectedValueOnce(
      new Error("Connection terminated unexpectedly"),
    );
    const pool = retryPool(connect);

    bindTransientPgPoolConnectRetry(pool);

    await expect(pool.connect()).resolves.toBe(connected);
    expect(connect).toHaveBeenCalledTimes(2);
    expect(console.warn).toHaveBeenCalledWith(
      "[DB] Retrying pool connect after transient failure:",
      "Connection terminated unexpectedly",
    );
  });

  it("does not retry a non-transient checkout error", async () => {
    const connect = jest.fn<() => Promise<ReturnType<typeof client>>>(
      async () => {
        throw new Error("password authentication failed");
      },
    );
    const pool = retryPool(connect);

    bindTransientPgPoolConnectRetry(pool);

    await expect(pool.connect()).rejects.toThrow(
      "password authentication failed",
    );
    expect(connect).toHaveBeenCalledTimes(1);
    expect(console.warn).not.toHaveBeenCalled();
  });

  it("throws the last transient error after the retry also fails", async () => {
    const connect = jest.fn<() => Promise<ReturnType<typeof client>>>(
      async () => {
        throw new Error("Connection terminated unexpectedly");
      },
    );
    const pool = retryPool(connect);

    bindTransientPgPoolConnectRetry(pool);

    await expect(pool.connect()).rejects.toThrow(
      "Connection terminated unexpectedly",
    );
    expect(connect).toHaveBeenCalledTimes(2);
  });

  it("retries the callback form of connect once", async () => {
    const connected = client();
    const connect = jest.fn(async () => connected);
    connect.mockRejectedValueOnce(new Error("connect timeout"));
    const pool = retryPool(connect);

    bindTransientPgPoolConnectRetry(pool);

    await new Promise<void>((resolve, reject) => {
      pool.connect((error, checkedOutClient) => {
        if (error || !checkedOutClient) {
          reject(error ?? new Error("missing client"));
          return;
        }

        expect(checkedOutClient).toBe(connected);
        resolve();
      });
    });

    expect(connect).toHaveBeenCalledTimes(2);
  });

  it("warns with an unknown message when the transient failure is not an Error", async () => {
    const connected = client();
    const connect = jest.fn(async () => connected);
    connect.mockRejectedValueOnce({ code: "ECONNRESET" });
    const pool = retryPool(connect);

    bindTransientPgPoolConnectRetry(pool);

    await expect(pool.connect()).resolves.toBe(connected);
    expect(console.warn).toHaveBeenCalledWith(
      "[DB] Retrying pool connect after transient failure:",
      "unknown",
    );
  });

  it("releases the client when the callback form calls done", async () => {
    const connected = client();
    const connect = jest.fn(async () => connected);
    const pool = retryPool(connect);
    const releaseError = new Error("release");

    bindTransientPgPoolConnectRetry(pool);

    await new Promise<void>((resolve, reject) => {
      pool.connect((error, checkedOutClient, done) => {
        if (error || !checkedOutClient) {
          reject(error ?? new Error("missing client"));
          return;
        }

        done(releaseError);
        expect(checkedOutClient.release).toHaveBeenCalledWith(releaseError);
        resolve();
      });
    });
  });

  it("passes an Error through the callback form when the retry fails", async () => {
    const failure = new Error("Connection terminated unexpectedly");
    const connect = jest.fn<() => Promise<ReturnType<typeof client>>>(
      async () => {
        throw failure;
      },
    );
    const pool = retryPool(connect);

    bindTransientPgPoolConnectRetry(pool);

    const reported = await new Promise<Error>((resolve, reject) => {
      pool.connect((error, _client, done) => {
        if (!error) {
          reject(new Error("expected a connect error"));
          return;
        }

        done();
        resolve(error);
      });
    });

    expect(reported).toBe(failure);
    expect(connect).toHaveBeenCalledTimes(2);
  });

  it("reports a non-Error callback failure as an Error", async () => {
    const connect = jest.fn<() => Promise<ReturnType<typeof client>>>(
      async () => {
        throw { code: "ETIMEDOUT" };
      },
    );
    const pool = retryPool(connect);

    bindTransientPgPoolConnectRetry(pool);

    const reported = await new Promise<Error>((resolve, reject) => {
      pool.connect((error, _client, done) => {
        if (!error) {
          reject(new Error("expected a connect error"));
          return;
        }

        done();
        resolve(error);
      });
    });

    expect(reported).toBeInstanceOf(Error);
    expect(reported.message).toBe("[object Object]");
    expect(connect).toHaveBeenCalledTimes(2);
  });
});
