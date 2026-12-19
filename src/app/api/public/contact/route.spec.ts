import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { NextRequest, NextResponse } from "next/server";
import type { VerifiedDiscogsUser } from "src/lib/auth-request";
import { publicContactFormBodyFactory } from "src/tests/factories/PublicContactFormBody.factory";
import { verifiedDiscogsUserFactory } from "src/tests/factories/VerifiedDiscogsUser.factory";

const mockGetVerifiedUserFromRequest =
  jest.fn<
    (
      request: NextRequest,
    ) => Promise<{ user: VerifiedDiscogsUser } | { error: Response }>
  >();
const mockSendContactFormEmails = jest.fn<(input: unknown) => Promise<void>>();
const mockSendContactFormSlackNotification =
  jest.fn<(input: unknown) => Promise<void>>();

jest.mock("src/lib/auth-request", () => ({
  getVerifiedUserFromRequest: (request: NextRequest) =>
    mockGetVerifiedUserFromRequest(request),
}));

jest.mock("src/lib/sendContactFormEmails.server", () => ({
  sendContactFormEmails: (input: unknown) => mockSendContactFormEmails(input),
}));

jest.mock("src/lib/sendContactFormSlackNotification.server", () => ({
  sendContactFormSlackNotification: (input: unknown) =>
    mockSendContactFormSlackNotification(input),
}));

jest.mock("src/lib/ip-rate-limit", () => ({
  getIpRateLimitResponse: jest.fn(() => null),
  PUBLIC_CONTACT_FORM_RATE_LIMIT_CONFIG: {},
}));

type RouteModule = typeof import("src/app/api/public/contact/route");

let postContact: RouteModule["POST"];

const createRequest = (body: unknown) =>
  new NextRequest("http://localhost:6767/api/public/contact", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

const unauthorizedResponse = NextResponse.json(
  { error: "Unauthorized" },
  { status: 401 },
);

beforeAll(async () => {
  const routeModule = await import("src/app/api/public/contact/route");
  postContact = routeModule.POST;
});

describe("POST /api/public/contact", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetVerifiedUserFromRequest.mockResolvedValue({
      error: unauthorizedResponse,
    });
    mockSendContactFormEmails.mockResolvedValue(undefined);
    mockSendContactFormSlackNotification.mockResolvedValue(undefined);
    jest.spyOn(NextResponse, "json").mockImplementation((body, init) => {
      return new NextResponse(JSON.stringify(body), init);
    });
  });

  it("returns 401 when there is no verified session", async () => {
    const response = await postContact(
      createRequest(publicContactFormBodyFactory.build()),
    );
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(body.error).toBe("Unauthorized");
    expect(mockSendContactFormEmails).not.toHaveBeenCalled();
    expect(mockSendContactFormSlackNotification).not.toHaveBeenCalled();
  });

  it("returns 400 for an invalid body", async () => {
    mockGetVerifiedUserFromRequest.mockResolvedValueOnce({
      user: verifiedDiscogsUserFactory.build(),
    });

    const response = await postContact(
      createRequest({ message: "only message" }),
    );
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toEqual(expect.any(String));
    expect(mockSendContactFormEmails).not.toHaveBeenCalled();
    expect(mockSendContactFormSlackNotification).not.toHaveBeenCalled();
  });

  it("accepts a valid body and queues support email and Slack notification", async () => {
    mockGetVerifiedUserFromRequest.mockResolvedValueOnce({
      user: verifiedDiscogsUserFactory.build({
        userId: 42,
        username: "waxdj",
      }),
    });

    const payload = publicContactFormBodyFactory.featureRequest();

    const response = await postContact(createRequest(payload));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({ success: true });
    expect(mockSendContactFormEmails).toHaveBeenCalledWith(
      expect.objectContaining({
        category: "feature_request",
        email: payload.email,
        message: payload.message,
        name: payload.name,
        discogsUserId: "42",
        username: "waxdj",
      }),
    );
    expect(mockSendContactFormSlackNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        category: "feature_request",
        email: payload.email,
        message: payload.message,
        name: payload.name,
        discogsUserId: "42",
        username: "waxdj",
      }),
    );
  });

  it("when the IP rate limit responds, returns that response without sending email", async () => {
    const { getIpRateLimitResponse } = await import("src/lib/ip-rate-limit");
    const rateLimited = NextResponse.json(
      { error: "Too many requests" },
      { status: 429 },
    );

    jest.mocked(getIpRateLimitResponse).mockReturnValueOnce(rateLimited);

    const response = await postContact(
      createRequest(publicContactFormBodyFactory.build()),
    );

    expect(response.status).toBe(429);
    expect(mockSendContactFormEmails).not.toHaveBeenCalled();
    expect(mockSendContactFormSlackNotification).not.toHaveBeenCalled();
  });
});
