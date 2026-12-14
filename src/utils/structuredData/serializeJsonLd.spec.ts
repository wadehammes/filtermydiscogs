import { describe, expect, it } from "@jest/globals";
import { serializeJsonLd } from "./serializeJsonLd";

describe("serializeJsonLd", () => {
  it("when the payload contains script markup, hex-escapes angle brackets in the script text", () => {
    const payload = {
      name: "</script><script>alert(1)</script>",
    };
    const serialized = serializeJsonLd(payload);

    expect(serialized).not.toContain("</script>");
    expect(serialized).toContain("\\u003c/script>");
    expect(JSON.parse(serialized)).toEqual(payload);
  });

  it("when strings include ampersands or query URLs, preserves literal characters in JSON", () => {
    const payload = {
      name: "Tom & Jerry",
      image: "https://i.discogs.com/x.jpg?sig=1&token=2",
    };
    const serialized = serializeJsonLd(payload);

    const parsed = JSON.parse(serialized) as {
      name: string;
      image: string;
    };
    expect(parsed.name).toBe("Tom & Jerry");
    expect(parsed.image).toBe("https://i.discogs.com/x.jpg?sig=1&token=2");
    expect(serialized).not.toContain("&amp;");
  });

  it("when nested objects include angle brackets, escapes every serialized less-than", () => {
    const payload = {
      "@graph": [
        {
          name: "<img src=x onerror=alert(1)>",
        },
      ],
    };
    const serialized = serializeJsonLd(payload);

    expect(serialized).not.toContain("<img");
    expect(JSON.parse(serialized)).toEqual(payload);
  });
});
