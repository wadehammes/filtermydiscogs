import { describe, expect, it } from "@jest/globals";
import { HomeJsonLd } from "src/components/Login/HomeJsonLd.component";
import { render } from "test-utils";

describe("HomeJsonLd", () => {
  it("serializes home structured data into a json-ld script tag", () => {
    const { container } = render(<HomeJsonLd />);
    const script = container.querySelector("#home-json-ld");

    expect(script).toHaveAttribute("type", "application/ld+json");
    const parsed = JSON.parse(script?.textContent ?? "{}") as {
      "@graph": Array<{ "@type": string }>;
    };
    expect(
      parsed["@graph"].some((node) => node["@type"] === "Organization"),
    ).toBe(true);
  });
});
