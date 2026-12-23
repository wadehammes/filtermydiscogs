import { describe, expect, it } from "@jest/globals";
import { ForAgentsCopyUrlButton } from "src/components/ForAgents/ForAgentsCopyUrlButton.client";
import { render, screen } from "test-utils";

describe("ForAgentsCopyUrlButton", () => {
  it("renders a copy URL control for the given href", () => {
    render(
      <ForAgentsCopyUrlButton url="https://www.filtermydisco.gs/llms.txt" />,
    );

    expect(
      screen.getByRole("button", { name: "Copy URL" }),
    ).toBeInTheDocument();
  });
});
