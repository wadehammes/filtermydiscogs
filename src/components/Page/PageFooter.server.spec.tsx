import { describe, expect, it, jest } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { CONTACT_NAV_LABEL } from "src/constants/contactForm.constants";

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
    SupportProjectNavLink: ({ children }: { children: ReactNode }) => (
      <span>{children}</span>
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
  });
});
