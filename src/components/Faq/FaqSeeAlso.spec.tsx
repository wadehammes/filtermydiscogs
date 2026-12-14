import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import userEvent from "@testing-library/user-event";
import type { ComponentProps, ReactElement } from "react";
import { FaqSeeAlso } from "src/components/Faq/FaqSeeAlso.component";
import { faqSeeAlsoLink } from "src/constants/faqAnswerShape.constants";
import { AppNavigationTestRoot } from "src/tests/mocks/setupMockAppNavigation.mock";
import { render, screen } from "test-utils";

const renderFaqSeeAlso = (
  ui: ReactElement<ComponentProps<typeof FaqSeeAlso>>,
) =>
  render(<AppNavigationTestRoot initialUrl="/faq">{ui}</AppNavigationTestRoot>);

describe("FaqSeeAlso", () => {
  let replaceState: jest.Mock;

  beforeEach(() => {
    replaceState = jest.fn();
    window.history.replaceState = replaceState;
  });

  it("when links is empty, renders nothing", () => {
    renderFaqSeeAlso(
      <FaqSeeAlso entryId="cost" links={[]} onHashNavigate={() => {}} />,
    );

    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
  });

  it("when the user cmd-clicks a same-page FAQ link, does not intercept navigation", async () => {
    const user = userEvent.setup();
    const onHashNavigate = jest.fn();
    const link = faqSeeAlsoLink("collection-ask", "Collection Ask");

    renderFaqSeeAlso(
      <FaqSeeAlso
        entryId="cost"
        links={[link]}
        onHashNavigate={onHashNavigate}
      />,
    );

    const faqLink = screen.getByRole("link", { name: link.label });
    await user.keyboard("{Meta>}");
    await user.click(faqLink);
    await user.keyboard("{/Meta}");

    expect(replaceState).not.toHaveBeenCalled();
    expect(onHashNavigate).not.toHaveBeenCalled();
  });

  it("renders related links in a labeled navigation region", () => {
    const link = faqSeeAlsoLink("collection-ask", "Collection Ask");

    renderFaqSeeAlso(
      <FaqSeeAlso entryId="cost" links={[link]} onHashNavigate={() => {}} />,
    );

    expect(
      screen.getByRole("navigation", { name: "Related" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: link.label })).toHaveAttribute(
      "href",
      link.href,
    );
  });

  it("when the user activates a same-page FAQ link, replaces the hash and notifies the parent", async () => {
    const user = userEvent.setup();
    const onHashNavigate = jest.fn();
    const link = faqSeeAlsoLink("collection-ask", "Collection Ask");

    renderFaqSeeAlso(
      <FaqSeeAlso
        entryId="cost"
        links={[link]}
        onHashNavigate={onHashNavigate}
      />,
    );

    await user.click(screen.getByRole("link", { name: link.label }));

    expect(replaceState).toHaveBeenCalledWith(null, "", link.href);
    expect(onHashNavigate).toHaveBeenCalled();
  });
});
