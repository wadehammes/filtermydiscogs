import { describe, expect, it, jest } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { CONTACT_NAV_LABEL } from "src/constants/contactForm.constants";
import { FOR_AGENTS_PAGE_TITLE } from "src/constants/forAgents.constants";
import {
  PAGE_FOOTER_CONTRIBUTE_ARIA_LABEL,
  PAGE_FOOTER_CONTRIBUTE_LABEL,
} from "src/constants/pageFooterNav.constants";

jest.mock("next/cache", () => ({
  cacheLife: jest.fn(),
}));

jest.mock("src/components/Page/PageFooterStats.server", () => ({
  PageFooterStats: () => null,
}));

jest.mock("src/components/Page/PageFooterStats.client", () => ({
  PageFooterStatsClient: () => null,
}));

jest.mock(
  "src/components/SupportProjectNavLink/SupportProjectNavLink.component",
  () => ({
    SupportProjectNavLink: ({
      children,
      donatePath,
      ...props
    }: {
      children: ReactNode;
      donatePath?: string;
    }) => (
      <a href={donatePath ?? "/about#support"} {...props}>
        {children}
      </a>
    ),
  }),
);

describe("PageFooter", () => {
  it("includes a contact page link in the footer meta row", async () => {
    const { PageFooter } = await import(
      "src/components/Page/PageFooter.server"
    );

    render(await PageFooter({}));

    expect(
      screen.getByRole("link", { name: CONTACT_NAV_LABEL }),
    ).toHaveAttribute("href", "/contact");
    expect(
      screen.getByRole("link", { name: FOR_AGENTS_PAGE_TITLE }),
    ).toHaveAttribute("href", "/for-agents");
    expect(
      screen.getByRole("link", { name: PAGE_FOOTER_CONTRIBUTE_ARIA_LABEL }),
    ).toHaveTextContent(PAGE_FOOTER_CONTRIBUTE_LABEL);
  });
});
