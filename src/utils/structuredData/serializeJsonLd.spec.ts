import { describe, expect, it } from "@jest/globals";
import { sanitizeJsonLdValue, serializeJsonLd } from "./serializeJsonLd";

describe("serializeJsonLd", () => {
  it("when the payload contains script markup, strips it before stringify", () => {
    const serialized = serializeJsonLd({
      name: "</script><script>alert(1)</script>",
    });

    expect(serialized).not.toContain("</script>");
    expect(JSON.parse(serialized)).toEqual({ name: "" });
  });

  it("when markup is nested to evade a single replace pass, strips every pass", () => {
    const serialized = serializeJsonLd({
      name: "<scr<script>ipt>alert(1)</scr</script>ipt>",
    });

    expect(serialized).not.toContain("</script>");
    expect(JSON.parse(serialized)).toEqual({ name: "ipt>alert(1)ipt>" });
  });

  it("when a string contains an unclosed script opener, removes the opener fragment", () => {
    const serialized = serializeJsonLd({
      name: "safe <script alert(1)",
    });

    expect(JSON.parse(serialized)).toEqual({ name: "safe " });
  });

  it("when the payload nests user strings, sanitizes every string leaf", () => {
    const sanitized = sanitizeJsonLdValue({
      "@graph": [
        {
          name: "<img src=x onerror=alert(1)>",
        },
      ],
    });

    expect(sanitized).toEqual({
      "@graph": [{ name: "" }],
    });
  });

  it("when strings include ampersands or query URLs, preserves literal characters in JSON", () => {
    const serialized = serializeJsonLd({
      name: "Tom & Jerry",
      image: "https://i.discogs.com/x.jpg?sig=1&token=2",
    });

    const parsed = JSON.parse(serialized) as {
      name: string;
      image: string;
    };
    expect(parsed.name).toBe("Tom & Jerry");
    expect(parsed.image).toBe("https://i.discogs.com/x.jpg?sig=1&token=2");
    expect(serialized).not.toContain("&amp;");
  });

  it("when sanitizeJsonLdValue receives non-string leaves, returns them unchanged", () => {
    expect(sanitizeJsonLdValue(0)).toBe(0);
    expect(sanitizeJsonLdValue(null)).toBeNull();
  });
});
