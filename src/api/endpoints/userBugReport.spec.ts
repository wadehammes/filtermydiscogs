import { describe, expect, it } from "@jest/globals";
import { FetchError } from "src/api/helpers";
import { apiOkResponseFactory } from "src/tests/factories/ApiOkResponse.factory";
import { userBugReportNotificationBodyFactory } from "src/tests/factories/UserBugReportNotificationBody.factory";
import {
  expectLastFetchCalledWithBody,
  mockFetchErrorOnce,
  mockFetchJsonOnce,
} from "src/tests/msw/mswFetchTestHelpers";
import { notifyBugReportReceipt } from "./userBugReport";

describe("notifyBugReportReceipt", () => {
  it("posts the bug report notification body", async () => {
    const body = userBugReportNotificationBodyFactory.fromUserMenu({
      message: "Something broke on the collection page",
      email: "user@example.com",
    });
    mockFetchJsonOnce(
      "post",
      "/api/user/bug-report-notification",
      apiOkResponseFactory.build(),
    );

    await expect(notifyBugReportReceipt(body)).resolves.toBeUndefined();

    await expectLastFetchCalledWithBody("/api/user/bug-report-notification", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify(body),
    });
  });

  it("throws FetchError when the response is not ok", async () => {
    mockFetchErrorOnce("post", "/api/user/bug-report-notification", 502);

    await expect(
      notifyBugReportReceipt(
        userBugReportNotificationBodyFactory.build({
          message: "Network broke",
        }),
      ),
    ).rejects.toBeInstanceOf(FetchError);
  });
});
