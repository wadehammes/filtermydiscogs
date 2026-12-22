import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { flattenE2eCoverageSourceMap } from "./e2e-coverage-sourcemap.mjs";

describe("e2e coverage source maps", () => {
  it("when a Turbopack indexed map has section offsets, flattens sources onto the generated file", async () => {
    const flattened = await flattenE2eCoverageSourceMap({
      version: 3,
      sources: [],
      sections: [
        {
          offset: { line: 0, column: 10 },
          map: {
            version: 3,
            sources: ["turbopack:///[project]/src/app/layout.tsx"],
            names: [],
            mappings: "AAAA",
            sourcesContent: [
              "export default function Layout() { return null; }\n",
            ],
          },
        },
      ],
    });

    assert.equal(flattened.sections, undefined);
    assert.deepEqual(flattened.sources, [
      "turbopack:///[project]/src/app/layout.tsx",
    ]);
    assert.equal(typeof flattened.mappings, "string");
    assert.ok(flattened.mappings.length > 0);
  });

  it("when a source map is already a regular map, returns the same sources and mappings", async () => {
    const sourceMap = {
      version: 3,
      sources: ["src/app/layout.tsx"],
      names: [],
      mappings: "AAAA",
    };

    assert.deepEqual(await flattenE2eCoverageSourceMap(sourceMap), sourceMap);
  });
});
