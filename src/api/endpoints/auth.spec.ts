import { describe, expect, it } from "@jest/globals";
import { authStatusFactory } from "src/tests/factories/AuthStatus.factory";
import { mutationSuccessFactory } from "src/tests/factories/MutationSuccess.factory";
import {
  expectLastFetchCalledWith,
  mockFetchErrorOnce,
  mockFetchJsonOnce,
} from "src/tests/msw/mswFetchTestHelpers";
import { checkAuth, clearData, logout } from "./auth";

describe("checkAuth", () => {
  it("returns auth status when authenticated", async () => {
    const mockAuth = authStatusFactory.authenticated({
      userId: "123456",
      username: "testuser",
    });
    mockFetchJsonOnce("get", "/api/auth/check", mockAuth);

    const result = await checkAuth();

    expect(result).toEqual(mockAuth);
    expectLastFetchCalledWith("/api/auth/check", {
      cache: "no-store",
      credentials: "include",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      method: "GET",
    });
  });

  it("returns auth status when not authenticated", async () => {
    const mockAuth = authStatusFactory.unauthenticated();
    mockFetchJsonOnce("get", "/api/auth/check", mockAuth);

    const result = await checkAuth();

    expect(result).toEqual(mockAuth);
  });

  it("throws error when response is not ok", async () => {
    mockFetchErrorOnce("get", "/api/auth/check", 500);

    await expect(checkAuth()).rejects.toThrow(
      "Fetch failed: 500 Internal Server Error",
    );
  });
});

describe("clearData", () => {
  it("clears data successfully", async () => {
    mockFetchJsonOnce(
      "post",
      "/api/auth/clear-data",
      mutationSuccessFactory.build(),
    );

    const result = await clearData();

    expect(result).toEqual({ success: true });
    expectLastFetchCalledWith("/api/auth/clear-data", {
      credentials: "include",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      method: "POST",
    });
  });

  it("throws error when response is not ok", async () => {
    mockFetchErrorOnce("post", "/api/auth/clear-data", 500);

    await expect(clearData()).rejects.toThrow(
      "Fetch failed: 500 Internal Server Error",
    );
  });
});

describe("logout", () => {
  it("logs out successfully", async () => {
    mockFetchJsonOnce(
      "post",
      "/api/auth/logout",
      mutationSuccessFactory.build(),
    );

    const result = await logout();

    expect(result).toEqual({ success: true });
    expectLastFetchCalledWith("/api/auth/logout", {
      credentials: "include",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      method: "POST",
    });
  });

  it("revokes tokens when preserveTokens is false", async () => {
    mockFetchJsonOnce(
      "post",
      "/api/auth/logout",
      mutationSuccessFactory.build(),
    );

    await logout({ preserveTokens: false });

    expectLastFetchCalledWith("/api/auth/logout?preserve_tokens=false", {
      credentials: "include",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      method: "POST",
    });
  });

  it("throws error when response is not ok", async () => {
    mockFetchErrorOnce("post", "/api/auth/logout", 500);

    await expect(logout()).rejects.toThrow(
      "Fetch failed: 500 Internal Server Error",
    );
  });
});
