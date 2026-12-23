import { CONTACT_NAV_LABEL } from "src/constants/contactForm.constants";
import { FOR_AGENTS_PAGE_TITLE } from "src/constants/forAgents.constants";

export type PageFooterNavItem = {
  href: string;
  label: string;
  ariaLabel?: string;
};

export const PAGE_FOOTER_NAV_ITEMS: readonly PageFooterNavItem[] = [
  { href: "/about", label: "About" },
  { href: "/faq", label: "FAQ" },
  {
    href: "/for-agents",
    label: "Agents",
    ariaLabel: FOR_AGENTS_PAGE_TITLE,
  },
  { href: "/contact", label: CONTACT_NAV_LABEL },
];

export const PAGE_FOOTER_CONTRIBUTE_LABEL = "Contribute";

export const PAGE_FOOTER_CONTRIBUTE_ARIA_LABEL = "Contribute to the project";
