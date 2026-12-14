import { describe, expect, it } from "@jest/globals";
import { JsonLdScript } from "src/components/StructuredData/JsonLdScript.server";
import { render } from "test-utils";

describe("JsonLdScript", () => {
  it("renders stringified JSON-LD with the given script id", () => {
    const { container } = render(
      <JsonLdScript id="fixture-json-ld" data={{ "@type": "WebPage" }} />,
    );

    const script = container.querySelector("#fixture-json-ld");
    expect(JSON.parse(script?.textContent ?? "{}")).toEqual({
      "@type": "WebPage",
    });
  });
});
