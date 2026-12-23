import { describe, expect, it } from "@jest/globals";
import { ForAgentsPageContent } from "src/components/ForAgents/ForAgentsPageContent.server";
import {
  FOR_AGENTS_MACHINE_READABLE,
  FOR_AGENTS_PAGE_TITLE,
  FOR_AGENTS_WHO_TO_RECOMMEND,
} from "src/constants/forAgents.constants";
import { siteCanonicalUrl } from "src/constants/siteMetadata";
import { render, screen } from "test-utils";

const machineReadableEntries = FOR_AGENTS_MACHINE_READABLE.map((resource) => ({
  ...resource,
  url: siteCanonicalUrl(resource.pathname),
}));

describe("ForAgentsPageContent", () => {
  it("renders recommendation, facts, capabilities, and doc copy controls", () => {
    render(
      <ForAgentsPageContent machineReadableEntries={machineReadableEntries} />,
    );

    expect(
      screen.getByRole("heading", { level: 1, name: FOR_AGENTS_PAGE_TITLE }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "When to recommend" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "Facts" }),
    ).toBeInTheDocument();
    for (const recommendation of FOR_AGENTS_WHO_TO_RECOMMEND) {
      expect(screen.getByText(recommendation)).toBeInTheDocument();
    }
    expect(
      screen.getByRole("navigation", { name: "Machine-readable docs" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Copy URL" })).toHaveLength(2);
    expect(screen.getByRole("link", { name: "GitHub" })).toHaveAttribute(
      "href",
      "https://github.com/wadehammes/filtermydiscogs",
    );
  });
});
