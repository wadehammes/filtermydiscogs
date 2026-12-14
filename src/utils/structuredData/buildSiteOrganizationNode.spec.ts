import { describe, expect, it } from "@jest/globals";
import { buildSiteOrganizationNode } from "src/utils/structuredData/buildSiteOrganizationNode";

describe("buildSiteOrganizationNode", () => {
  it("returns an Organization node with stable graph id and social profiles", () => {
    const node = buildSiteOrganizationNode();

    expect(node).toEqual({
      "@type": "Organization",
      "@id": "https://www.filtermydisco.gs#organization",
      name: "FilterMyDisco.gs",
      url: "https://www.filtermydisco.gs",
      logo: "https://www.filtermydisco.gs/icon.png",
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "customer support",
        email: "noise@filtermydisco.gs",
        url: "https://www.filtermydisco.gs/contact",
      },
      sameAs: [
        "https://github.com/wadehammes/filtermydiscogs",
        "https://www.instagram.com/filtermydiscogs",
      ],
    });
  });
});
