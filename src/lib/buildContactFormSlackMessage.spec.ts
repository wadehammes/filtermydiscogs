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
    expect(payload.text).toContain("fmd:contact_form");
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

  it("escapes mrkdwn metacharacters in reporter fields and message", () => {
    const payload = buildContactFormSlackPayload({
      category: "general",
      name: "<!channel>",
      email: "a@example.com",
      message: "See <https://evil.example|fake>",
      username: "everyone",
    });

    const serialized = JSON.stringify(payload.blocks);
    expect(serialized).not.toContain("<!channel>");
    expect(serialized).toContain("&lt;!channel&gt;");
    expect(serialized).not.toContain("<https://evil.example");
    expect(serialized).toContain("&lt;https://evil.example|fake&gt;");
  });

  it("keeps the Message block section within Slack mrkdwn size limits", () => {
    const payload = buildContactFormSlackPayload({
      category: "general",
      name: "wax-head",
      email: "reporter@example.com",
      message: Array.from({ length: 4000 }, () => "line").join("\n"),
    });

    const messageSection = payload.blocks?.find(
      (block) =>
        block.type === "section" &&
        (block.text as { text?: string } | undefined)?.text?.startsWith(
          "*Message*",
        ),
    ) as { text: { text: string } } | undefined;

    expect(messageSection?.text.text.length).toBeLessThanOrEqual(3000);
  });
});
