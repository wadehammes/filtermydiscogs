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

const mockGetOptionalVerifiedUserFromRequest =
  jest.fn<(request: NextRequest) => Promise<VerifiedDiscogsUser | null>>();
const mockSendContactFormEmails = jest.fn<(input: unknown) => Promise<void>>();

jest.mock("src/lib/auth-request", () => ({
  getOptionalVerifiedUserFromRequest: (request: NextRequest) =>
    mockGetOptionalVerifiedUserFromRequest(request),
}));

jest.mock("src/lib/sendContactFormEmails.server", () => ({
  sendContactFormEmails: (input: unknown) => mockSendContactFormEmails(input),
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

beforeAll(async () => {
  const routeModule = await import("src/app/api/public/contact/route");
  postContact = routeModule.POST;
});

describe("POST /api/public/contact", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetOptionalVerifiedUserFromRequest.mockResolvedValue(null);
    mockSendContactFormEmails.mockResolvedValue(undefined);
    jest.spyOn(NextResponse, "json").mockImplementation((body, init) => {
      return new NextResponse(JSON.stringify(body), init);
    });
  });

  it("returns 400 for an invalid body", async () => {
    const response = await postContact(
      createRequest({ message: "only message" }),
    );
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toEqual(expect.any(String));
    expect(mockSendContactFormEmails).not.toHaveBeenCalled();
  });

  it("accepts a valid body and queues support email", async () => {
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
  });

  it("attaches verified user metadata when session is present", async () => {
    mockGetOptionalVerifiedUserFromRequest.mockResolvedValueOnce(
      verifiedDiscogsUserFactory.build({
        userId: 42,
        username: "waxdj",
      }),
    );

    const payload = publicContactFormBodyFactory.build();
    const response = await postContact(createRequest(payload));

    expect(response.status).toBe(200);
    expect(mockSendContactFormEmails).toHaveBeenCalledWith(
      expect.objectContaining({
        discogsUserId: "42",
        username: "waxdj",
      }),
    );
  });
});
