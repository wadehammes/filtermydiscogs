import { describe, expect, it } from "@jest/globals";
import { buildContactFormSlackPayload } from "src/lib/buildContactFormSlackMessage";

describe("buildContactFormSlackPayload", () => {
  it("builds mrkdwn with category, reporter context, and message", () => {
    const payload = buildContactFormSlackPayload({
      category: "feature_request",
      name: "wax-head",
      email: "reporter@example.com",
      message: "Please add cassette support",
      username: "waxdj",
      discogsUserId: "42",
      adminUserLookupUrl: "https://www.filtermydisco.gs/admin#user-lookup",
    });

    expect(payload.text).toContain("Contact form");
    expect(payload.text).toContain("Feature idea");
    expect(payload.text).toContain("waxdj");
    expect(payload.text).toContain("reporter@example.com");
    expect(payload.text).toContain("Please add cassette support");
    expect(payload.blocks).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ type: "header" }),
        expect.objectContaining({ type: "section" }),
      ]),
    );
    const sectionText = JSON.stringify(payload.blocks);
    expect(sectionText).toContain("fmd:contact_form");
    expect(sectionText).toContain(
      "https://www.filtermydisco.gs/admin#user-lookup",
    );
  });

  it("truncates very long messages for Slack limits", () => {
    const longMessage = "x".repeat(5000);

    const payload = buildContactFormSlackPayload({
      category: "general",
      name: "wax-head",
      email: "reporter@example.com",
      message: longMessage,
    });

    expect(payload.text.length).toBeLessThan(4000);
    expect(payload.text).toContain("…");
  });
});
