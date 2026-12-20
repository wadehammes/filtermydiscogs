import {
  ABOUT_GITHUB_LINKS,
  ABOUT_SUPPORT_EMAIL,
} from "src/constants/about.constants";
import {
  CONTACT_PAGE_BUG_REPORT_TILE_BODY,
  CONTACT_PAGE_EMAIL_TILE_BODY,
  CONTACT_PAGE_FAQ_TILE_BODY,
} from "src/constants/contactForm.constants";
import { SUBMIT_BUG_REPORT_NAV_LABEL } from "src/constants/sentryUserFeedback.constants";
import {
  SITE_GITHUB_URL,
  SITE_INSTAGRAM_URL,
} from "src/constants/siteMetadata";

export const CONTACT_PAGE_SENTRY_BUG_REPORT_ACTION = "sentryBugReport" as const;

export const CONTACT_PAGE_LINK_TILES = [
  {
    id: "email",
    eyebrow: "Support",
    title: "Support Email",
    body: CONTACT_PAGE_EMAIL_TILE_BODY,
    links: [
      {
        href: `mailto:${ABOUT_SUPPORT_EMAIL}`,
        label: "Email us directly",
        external: true,
      },
    ],
  },
  {
    id: "faq",
    eyebrow: "Help",
    title: "FAQ",
    body: CONTACT_PAGE_FAQ_TILE_BODY,
    links: [{ href: "/faq", label: "Read the FAQ" }],
  },
  {
    id: "github",
    eyebrow: "GitHub",
    title: "GitHub",
    body: "Discuss, file issues, or read the source.",
    links: [
      {
        href: ABOUT_GITHUB_LINKS.discussions,
        label: "Discussions",
        external: true,
      },
      {
        href: ABOUT_GITHUB_LINKS.issues,
        label: "Issues",
        external: true,
      },
      {
        href: SITE_GITHUB_URL,
        label: "Source code",
        external: true,
      },
    ],
  },
  {
    id: "bugs",
    eyebrow: "Bugs",
    title: "Report a bug",
    body: CONTACT_PAGE_BUG_REPORT_TILE_BODY,
    links: [
      {
        action: CONTACT_PAGE_SENTRY_BUG_REPORT_ACTION,
        label: SUBMIT_BUG_REPORT_NAV_LABEL,
      },
    ],
  },
  {
    id: "instagram",
    eyebrow: "Social",
    title: "Instagram",
    body: "@filtermydiscogs",
    links: [
      {
        href: SITE_INSTAGRAM_URL,
        label: "Open Instagram",
        external: true,
      },
    ],
  },
  {
    id: "legal",
    eyebrow: "Legal",
    title: "Terms and support",
    body: "Privacy, account deletion, and one-time support.",
    links: [
      { href: "/legal", label: "Terms and privacy" },
      { href: "/about#support", label: "Support the app" },
    ],
  },
] as const;
