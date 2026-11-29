import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { api } from "src/api/urls";
import { useFeedbackDialogContactDefaults } from "src/hooks/useFeedbackDialogContactDefaults.hook";
import { mockApiResponse } from "src/tests/mocks/mockApiResponse";
import { testAuthenticatedAuthState } from "src/tests/utils/testAuthStates";
import { renderFeatureHook, waitFor } from "test-utils";

jest.mock("src/api/urls");

const mockApi = jest.mocked(api);

describe("useFeedbackDialogContactDefaults", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    Object.assign(mockApi, {
      userContact: jest.fn(),
    });
    mockApiResponse(
      true,
      mockApi.userContact,
      {
        email: "  user@example.com  ",
        pendingEmail: null,
        emailVerified: true,
        marketingEmailsOptIn: false,
      },
      new Error("user contact failed"),
    );
  });

  it("returns auth username and trimmed contact email when signed in", async () => {
    const { result } = renderFeatureHook(
      () => useFeedbackDialogContactDefaults(),
      {
        authInitialState: testAuthenticatedAuthState,
        includeCollectionSync: false,
      },
    );

    await waitFor(() => {
      expect(result.current).toEqual({
        defaultName: testAuthenticatedAuthState.username,
        defaultEmail: "user@example.com",
      });
    });
  });

  it("returns empty email while contact is still loading", () => {
    mockApi.userContact.mockImplementation(() => new Promise(() => {}));

    const { result } = renderFeatureHook(
      () => useFeedbackDialogContactDefaults(),
      {
        authInitialState: testAuthenticatedAuthState,
        includeCollectionSync: false,
      },
    );

    expect(result.current.defaultEmail).toBe("");
    expect(result.current.defaultName).toBe(
      testAuthenticatedAuthState.username,
    );
  });
});
