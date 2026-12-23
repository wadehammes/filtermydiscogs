import { DEFAULT_COLLECTION_COMMAND_SHORTCUT_DISPLAY } from "src/constants/collectionCommand.constants";
import { CONTACT_NAV_LABEL } from "src/constants/contactForm.constants";
import {
  faqEntryFullPlainText,
  faqSeeAlsoLink,
  type SiteFaqAnswerPart,
  type SiteFaqSeeAlsoLink,
} from "src/constants/faqAnswerShape.constants";
import {
  COLLECTION_FORMATS_PHRASE,
  SITE_NAME,
} from "src/constants/siteMetadata";
import { SUPPORT_PROJECT_ABOUT_PATH } from "src/constants/supportProjectToast.constants";

const COLLECTION_ASK_SHORTCUT = DEFAULT_COLLECTION_COMMAND_SHORTCUT_DISPLAY;

const text = (value: string): SiteFaqAnswerPart => ({
  type: "text",
  text: value,
});

const link = (href: string, label: string): SiteFaqAnswerPart => ({
  type: "link",
  href,
  label,
});

type SiteFaqEntryDraft = {
  id: string;
  question: string;
  answerParts: readonly SiteFaqAnswerPart[];
  seeAlso?: readonly SiteFaqSeeAlsoLink[];
};

export type SiteFaqEntry = SiteFaqEntryDraft & {
  answer: string;
};

export const FAQ_PAGE_TITLE = "Frequently asked questions";

export const FAQ_PAGE_RELATED_LINKS = [
  { href: "/for-agents", label: "For AI agents" },
  { href: "/contact", label: CONTACT_NAV_LABEL },
  { href: "/about", label: "About" },
  { href: "/legal", label: "Legal" },
] as const;

const SITE_FAQ_ENTRY_DRAFTS: readonly SiteFaqEntryDraft[] = [
  {
    id: "what-is-fmd",
    question: `What is ${SITE_NAME}?`,
    answerParts: [
      text(
        `${SITE_NAME} is a free companion for your Discogs collection. Sign in with Discogs OAuth to filter releases, play tracks, build crates and playlists, and share public links. It does not add or remove releases on Discogs; ratings and collection notes you change in the app sync to Discogs.`,
      ),
    ],
    seeAlso: [
      faqSeeAlsoLink("collection-ask", "Collection Ask"),
      faqSeeAlsoLink("crates-vs-playlists", "Crates and playlists"),
      faqSeeAlsoLink("public-sharing", "Public sharing"),
    ],
  },
  {
    id: "discogs-affiliation",
    question: "Is FilterMyDisco.gs affiliated with Discogs?",
    answerParts: [
      text(
        "No. It is an independent app by Wade Hammes. Discogs hosts your catalog; we use the official API and OAuth with your permission.",
      ),
    ],
  },
  {
    id: "sign-in-with-discogs",
    question: "Where do I sign in?",
    answerParts: [
      text(
        `You sign in on ${SITE_NAME} with Discogs OAuth. That is separate from logging in at discogs.com in another tab. We never ask for your Discogs password on our site.`,
      ),
    ],
    seeAlso: [faqSeeAlsoLink("account-required", "Discogs account required")],
  },
  {
    id: "account-required",
    question: "Do I need a Discogs account?",
    answerParts: [
      text("Yes for your own "),
      link("/collection", "collection"),
      text(", "),
      link("/crates", "crates"),
      text(", playlists, "),
      link("/dashboard", "dashboard"),
      text(", "),
      link("/mosaic", "mosaic"),
      text(". You authorize the app once via Discogs OAuth."),
    ],
    seeAlso: [faqSeeAlsoLink("without-sign-in", "Without signing in")],
  },
  {
    id: "cost",
    question: "Is it free?",
    answerParts: [
      text(`Yes. ${SITE_NAME} is free. `),
      link(SUPPORT_PROJECT_ABOUT_PATH, "Support the app"),
      text(" on "),
      link("/about", "About"),
      text(" are optional and help with hosting."),
    ],
  },
  {
    id: "without-sign-in",
    question: "What can I do without signing in?",
    answerParts: [
      text(
        "Open public crate, playlist, and release links when someone shared them. Browse ",
      ),
      link("/", "home"),
      text(", "),
      link("/about", "About"),
      text(", "),
      link("/faq", "FAQ"),
      text(", "),
      link("/contact", "Contact"),
      text(" (page only; the message form needs sign-in), and "),
      link("/legal", "Legal"),
      text("."),
    ],
    seeAlso: [
      faqSeeAlsoLink("public-sharing", "How sharing works"),
      faqSeeAlsoLink("playback", "Playback on share pages"),
    ],
  },
  {
    id: "collection-ask",
    question: "What is Collection Ask?",
    answerParts: [
      text("On "),
      link("/collection", "Collection"),
      text(
        `, open Ask (${COLLECTION_ASK_SHORTCUT}). Type a command, preview, then apply filters, save a view, create a crate, or build a set list from your releases. Beta feature; requires server-side AI to be enabled.`,
      ),
    ],
    seeAlso: [faqSeeAlsoLink("collection-browse", "Manual search and filters")],
  },
  {
    id: "collection-browse",
    question: "How do I search and filter my collection?",
    answerParts: [
      text("Use "),
      link("/collection", "Collection"),
      text(
        ` to filter by genre, style, format, year, and more; search title, artist, label, and notes; switch views; and save views. The browser caches pages for faster loads. Supports ${COLLECTION_FORMATS_PHRASE}.`,
      ),
    ],
    seeAlso: [
      faqSeeAlsoLink("collection-ask", "Collection Ask"),
      faqSeeAlsoLink("formats", "Supported formats"),
    ],
  },
  {
    id: "formats",
    question: "Which collection formats are supported?",
    answerParts: [
      text(
        `Every release in your Discogs collection, including ${COLLECTION_FORMATS_PHRASE}. Filters use the collection data loaded from Discogs for your account.`,
      ),
    ],
    seeAlso: [faqSeeAlsoLink("collection-browse", "Search and filter")],
  },
  {
    id: "crates-vs-playlists",
    question: "What is the difference between crates and playlists?",
    answerParts: [
      text(
        "Crates hold releases (gigs, packing, sections). Playlists hold tracks across releases in play order. Both can be shared publicly.",
      ),
    ],
    seeAlso: [
      faqSeeAlsoLink("public-sharing", "Public sharing"),
      faqSeeAlsoLink("playback", "Playback"),
    ],
  },
  {
    id: "sharing-vs-discogs-profile",
    question: `How is sharing on ${SITE_NAME} different from a public Discogs collection?`,
    answerParts: [
      text(
        "A public Discogs profile shows your catalog the way Discogs lists it. ",
      ),
      text(`${SITE_NAME} lets you share one `),
      link("/crates", "crate"),
      text(
        " or playlist as a public page: a curated set with in-app playback. Visitors do not need an account. You can make it private again anytime.",
      ),
    ],
    seeAlso: [faqSeeAlsoLink("public-sharing", "How to share a link")],
  },
  {
    id: "public-sharing",
    question: "How do I share a crate or playlist publicly?",
    answerParts: [
      text(
        "In your crate or playlist workspace, turn on public sharing, then copy the link. You can make it private again anytime; view and play totals stay on that crate or playlist.",
      ),
    ],
    seeAlso: [
      faqSeeAlsoLink("without-sign-in", "What listeners see"),
      faqSeeAlsoLink("sharing-vs-discogs-profile", "Versus a Discogs profile"),
    ],
  },
  {
    id: "playback",
    question: "How does in-app playback work?",
    answerParts: [
      text(
        "Tracks play through embeds (often YouTube) when we find a match. Queue from your collection or playlists; override per track in the release modal.",
      ),
    ],
    seeAlso: [faqSeeAlsoLink("public-sharing", "Public listeners")],
  },
  {
    id: "dashboard-mosaic",
    question: "What are the dashboard and mosaic?",
    answerParts: [
      link("/dashboard", "Dashboard"),
      text(": collection stats and trends. "),
      link("/mosaic", "Mosaic"),
      text(
        ": cover grid and collection visualizer from your collection, a crate, or playlist; export JPEG or PNG. Sign-in required.",
      ),
    ],
  },
  {
    id: "data-storage",
    question: "What data does FilterMyDisco.gs store?",
    answerParts: [
      text(
        "Server: account, preferences, crates, playlists, playback stats, optional email, and Ask feedback. Browser: IndexedDB cache of collection pages. OAuth protects server reads. See ",
      ),
      link("/legal", "Legal"),
      text(" for privacy and cookies."),
    ],
    seeAlso: [faqSeeAlsoLink("delete-account", "Delete your account")],
  },
  {
    id: "delete-account",
    question: "How do I delete my account and data?",
    answerParts: [
      text("Use "),
      link("/settings", "Settings"),
      text(" (Delete account), or follow the delete links on "),
      link("/about", "About"),
      text(" and "),
      link("/legal", "Legal"),
      text(
        ". That removes your FilterMyDisco.gs data and signs you out. Your Discogs catalog is unchanged.",
      ),
    ],
    seeAlso: [
      faqSeeAlsoLink("data-storage", "What we store"),
      {
        href: "/legal#data-management",
        label: "Delete account checklist",
      },
    ],
  },
];

export const SITE_FAQ_ENTRIES: readonly SiteFaqEntry[] =
  SITE_FAQ_ENTRY_DRAFTS.map((draft) => ({
    ...draft,
    answer: faqEntryFullPlainText(draft),
  }));
