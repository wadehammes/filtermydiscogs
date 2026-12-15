import { describe, expect, it } from "@jest/globals";
import {
  buildSchemaOrgGraph,
  SCHEMA_ORG_CONTEXT,
} from "src/utils/structuredData/buildSchemaOrgGraph";

describe("buildSchemaOrgGraph", () => {
  it("when given nodes, wraps them in a schema.org context graph without mutating the input array", () => {
    const nodes = [{ "@type": "WebPage", name: "About" }];
    const graph = buildSchemaOrgGraph(nodes);

    expect(graph).toEqual({
      "@context": SCHEMA_ORG_CONTEXT,
      "@graph": [{ "@type": "WebPage", name: "About" }],
    });
    expect(graph["@graph"]).not.toBe(nodes);
    const mutated = [
      ...nodes,
      { "@type": "Organization", name: "FilterMyDisco.gs" },
    ];
    expect(mutated).toHaveLength(2);
    expect(graph["@graph"]).toHaveLength(1);
  });

  it("when given an empty node list, returns an empty graph array", () => {
    expect(buildSchemaOrgGraph([])).toEqual({
      "@context": SCHEMA_ORG_CONTEXT,
      "@graph": [],
    });
  });
});
