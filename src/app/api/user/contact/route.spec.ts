import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { NextRequest, NextResponse } from "next/server";
import { ormTimestamp } from "src/lib/db";
import { prismaUserFactory } from "src/tests/factories/User.factory";
import { verifiedDiscogsUserFactory } from "src/tests/factories/VerifiedDiscogsUser.factory";
import { createDbModuleMock } from "src/tests/mocks/mockDb";

const dbMock = createDbModuleMock();

jest.mock("src/lib/db", () => dbMock);

jest.mock("src/lib/api-helpers");
jest.mock("src/lib/welcomeSignupEmail.server", () => ({
  sendWelcomeSignupEmailIfEligible: jest.fn(),
}));
jest.mock("src/lib/sendUserEmailVerification.server", () => ({
  sendUserEmailVerification: jest.fn(),
}));

type RouteModule = typeof import("src/app/api/user/contact/route");
type ApiHelpersModule = typeof import("src/lib/api-helpers");
type DbModule = typeof import("src/lib/db");

let Get: RouteModule["GET"];
let Patch: RouteModule["PATCH"];
let mockGetVerifiedUser: jest.MockedFunction<
  ApiHelpersModule["getVerifiedUserFromRequestWithRateLimit"]
>;
let mockUsersFirst: jest.MockedFunction<DbModule["orm"]["Users"]["first"]>;
let mockUsersUpsert: jest.MockedFunction<DbModule["orm"]["Users"]["upsert"]>;
let mockSendWelcomeSignupEmailIfEligible: jest.MockedFunction<
  typeof import("src/lib/welcomeSignupEmail.server")["sendWelcomeSignupEmailIfEligible"]
>;
let mockSendUserEmailVerification: jest.MockedFunction<
  typeof import("src/lib/sendUserEmailVerification.server")["sendUserEmailVerification"]
>;

const USER_ID = 42;
const USERNAME = "crate-digger";

const verifiedUser = verifiedDiscogsUserFactory.asVerifiedResult({
  userId: USER_ID,
  username: USERNAME,
});

const verifiedContactRow = () =>
  ({
    email: "dig@example.com",
    emailVerifiedAt: ormTimestamp(new Date("2026-01-01T00:00:00.000Z")),
    emailPending: null,
    marketingEmailsOptIn: true,
  }) as Awaited<ReturnType<typeof mockUsersFirst>>;

const fullUpsertRow = (
  overrides: Partial<ReturnType<typeof prismaUserFactory.build>>,
) =>
  prismaUserFactory.build({
    discogsUserId: USER_ID,
    ...overrides,
  });

beforeAll(async () => {
  const [routeModule, apiHelpers] = await Promise.all([
    import("src/app/api/user/contact/route"),
    import("src/lib/api-helpers"),
  ]);

  Get = routeModule.GET;
  Patch = routeModule.PATCH;
  mockGetVerifiedUser = jest.mocked(
    apiHelpers.getVerifiedUserFromRequestWithRateLimit,
  );
  const welcomeEmail = await import("src/lib/welcomeSignupEmail.server");
  mockSendWelcomeSignupEmailIfEligible = jest.mocked(
    welcomeEmail.sendWelcomeSignupEmailIfEligible,
  );
  const verificationEmail = await import(
    "src/lib/sendUserEmailVerification.server"
  );
  mockSendUserEmailVerification = jest.mocked(
    verificationEmail.sendUserEmailVerification,
  );
});

beforeEach(async () => {
  const db = await import("src/lib/db");
  mockUsersFirst = jest.mocked(db.orm.Users.first);
  mockUsersUpsert = jest.mocked(db.orm.Users.upsert);
});

describe("/api/user/contact", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSendWelcomeSignupEmailIfEligible.mockResolvedValue(undefined);
    mockSendUserEmailVerification.mockResolvedValue(undefined);
    jest.spyOn(NextResponse, "json").mockImplementation((body, init) => {
      return new NextResponse(JSON.stringify(body), init);
    });
    mockGetVerifiedUser.mockResolvedValue(verifiedUser);
    mockUsersFirst.mockResolvedValue(verifiedContactRow());
    mockUsersUpsert.mockResolvedValue(fullUpsertRow({}));
  });

  it("returns 401 when the session is not verified", async () => {
    mockGetVerifiedUser.mockResolvedValue({
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    });

    const getResponse = await Get(
      new NextRequest("http://localhost/api/user/contact"),
    );
    const patchResponse = await Patch(
      new NextRequest("http://localhost/api/user/contact", {
        method: "PATCH",
        body: JSON.stringify({ email: "dig@example.com" }),
      }),
    );

    expect(getResponse.status).toBe(401);
    expect(patchResponse.status).toBe(401);
    expect(mockUsersFirst).not.toHaveBeenCalled();
    expect(mockUsersUpsert).not.toHaveBeenCalled();
  });

  it("GET returns stored contact without writing", async () => {
    const response = await Get(
      new NextRequest("http://localhost/api/user/contact"),
    );

    expect(response.status).toBe(200);
    expect(dbMock.orm.Users.where).toHaveBeenCalledWith({
      discogsUserId: USER_ID,
    });
    await expect(response.json()).resolves.toEqual({
      email: "dig@example.com",
      pendingEmail: null,
      emailVerified: true,
      marketingEmailsOptIn: true,
    });
  });

  it("PATCH rejects marketing opt-in without a verified email", async () => {
    mockUsersFirst.mockResolvedValue({
      email: "dig@example.com",
      emailVerifiedAt: null,
      emailPending: null,
      marketingEmailsOptIn: false,
    } as Awaited<ReturnType<typeof mockUsersFirst>>);

    const response = await Patch(
      new NextRequest("http://localhost/api/user/contact", {
        method: "PATCH",
        body: JSON.stringify({ marketingEmailsOptIn: true }),
      }),
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Verify your email before opting in to marketing emails",
    });
    expect(mockUsersUpsert).not.toHaveBeenCalled();
  });

  it("PATCH starts verification when the email address changes", async () => {
    mockUsersFirst.mockResolvedValue(verifiedContactRow());
    mockUsersUpsert.mockResolvedValue(
      fullUpsertRow({
        email: "dig@example.com",
        emailVerifiedAt: null,
        emailPending: "new@example.com",
        marketingEmailsOptIn: false,
      }),
    );

    const response = await Patch(
      new NextRequest("http://localhost/api/user/contact", {
        method: "PATCH",
        body: JSON.stringify({
          email: "new@example.com",
          marketingEmailsOptIn: true,
        }),
      }),
    );

    expect(response.status).toBe(200);
    expect(mockUsersUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        update: expect.objectContaining({
          emailPending: "new@example.com",
          emailVerifiedAt: null,
          marketingEmailsOptIn: false,
          emailVerificationTokenHash: expect.any(String),
        }),
      }),
    );
    expect(mockSendUserEmailVerification).toHaveBeenCalledWith({
      to: "new@example.com",
      token: expect.any(String),
      siteOrigin: "http://localhost",
    });
    await expect(response.json()).resolves.toEqual({
      email: "dig@example.com",
      pendingEmail: "new@example.com",
      emailVerified: false,
      marketingEmailsOptIn: false,
    });
    expect(mockSendWelcomeSignupEmailIfEligible).not.toHaveBeenCalled();
  });

  it("PATCH resends verification when resendEmailVerification is true", async () => {
    mockUsersFirst.mockResolvedValue({
      email: "dig@example.com",
      emailVerifiedAt: null,
      emailPending: "new@example.com",
      marketingEmailsOptIn: false,
    } as Awaited<ReturnType<typeof mockUsersFirst>>);
    mockUsersUpsert.mockResolvedValue(
      fullUpsertRow({
        emailVerifiedAt: null,
        emailPending: "new@example.com",
        marketingEmailsOptIn: false,
      }),
    );

    const response = await Patch(
      new NextRequest("http://localhost/api/user/contact", {
        method: "PATCH",
        body: JSON.stringify({ resendEmailVerification: true }),
      }),
    );

    expect(response.status).toBe(200);
    expect(mockUsersUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        update: expect.objectContaining({
          emailPending: "new@example.com",
          emailVerificationTokenHash: expect.any(String),
        }),
      }),
    );
    expect(mockSendUserEmailVerification).toHaveBeenCalledWith({
      to: "new@example.com",
      token: expect.any(String),
      siteOrigin: "http://localhost",
    });
  });

  it("PATCH does not promote pending email when resubmitting the same address", async () => {
    mockUsersFirst.mockResolvedValue({
      email: "dig@example.com",
      emailVerifiedAt: null,
      emailPending: "new@example.com",
      marketingEmailsOptIn: false,
    } as Awaited<ReturnType<typeof mockUsersFirst>>);

    const response = await Patch(
      new NextRequest("http://localhost/api/user/contact", {
        method: "PATCH",
        body: JSON.stringify({ email: "new@example.com" }),
      }),
    );

    expect(response.status).toBe(200);
    expect(mockUsersUpsert).not.toHaveBeenCalled();
    expect(mockSendUserEmailVerification).not.toHaveBeenCalled();
    expect(mockSendWelcomeSignupEmailIfEligible).not.toHaveBeenCalled();
    await expect(response.json()).resolves.toEqual({
      email: "dig@example.com",
      pendingEmail: "new@example.com",
      emailVerified: false,
      marketingEmailsOptIn: false,
    });
  });

  it("PATCH saves marketing opt-in when the email is already verified", async () => {
    mockUsersFirst.mockResolvedValue({
      email: "dig@example.com",
      emailVerifiedAt: ormTimestamp(new Date()),
      emailPending: null,
      marketingEmailsOptIn: false,
    } as Awaited<ReturnType<typeof mockUsersFirst>>);
    mockUsersUpsert.mockResolvedValue(
      fullUpsertRow({
        email: "dig@example.com",
        emailVerifiedAt: ormTimestamp(new Date()),
        marketingEmailsOptIn: true,
      }),
    );

    const response = await Patch(
      new NextRequest("http://localhost/api/user/contact", {
        method: "PATCH",
        body: JSON.stringify({ marketingEmailsOptIn: true }),
      }),
    );

    expect(response.status).toBe(200);
    expect(mockSendUserEmailVerification).not.toHaveBeenCalled();
    await expect(response.json()).resolves.toEqual({
      email: "dig@example.com",
      pendingEmail: null,
      emailVerified: true,
      marketingEmailsOptIn: true,
    });
  });
});
