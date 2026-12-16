import { describe, expect, it } from "@jest/globals";
import { formatAdminPulseRelativeTime } from "src/utils/adminPulseEvent";

describe("formatAdminPulseRelativeTime", () => {
  it("when the timestamp is invalid, returns the original string", () => {
    expect(formatAdminPulseRelativeTime("not-a-date", 0)).toBe("not-a-date");
  });

  it("when the timestamp is one hour ago, returns hours ago copy", () => {
    const nowMs = Date.parse("2026-06-15T12:00:00.000Z");
    expect(
      formatAdminPulseRelativeTime("2026-06-15T11:00:00.000Z", nowMs),
    ).toBe("1h ago");
  });
});
