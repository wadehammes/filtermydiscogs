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
});
