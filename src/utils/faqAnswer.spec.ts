import { describe, expect, it } from "@jest/globals";
import {
  faqAnswerPlainText,
  faqEntryFullPlainText,
  faqEntryHref,
  faqSeeAlsoLink,
  type SiteFaqAnswerPart,
} from "src/constants/faqAnswerShape.constants";
import { parseFaqEntryIdFromQuestionHash } from "src/utils/faqAnswer";

describe("faqAnswer", () => {
  it("when building plain text, concatenates text parts and link labels without markup", () => {
    const parts: SiteFaqAnswerPart[] = [
      { type: "text", text: "Free companion app." },
    ];

    expect(faqAnswerPlainText(parts)).toBe("Free companion app.");
  });

  it("when answer parts mix text and links, plain text uses link labels", () => {
    const parts: SiteFaqAnswerPart[] = [
      { type: "text", text: "Free. " },
      { type: "link", href: "/about#support", label: "Support the app" },
      { type: "text", text: " on About." },
    ];

    expect(faqAnswerPlainText(parts)).toBe("Free. Support the app on About.");
  });

  it("when seeAlso links exist, appends related labels for structured data", () => {
    expect(
      faqEntryFullPlainText({
        answerParts: [{ type: "text", text: "Sign in required." }],
        seeAlso: [faqSeeAlsoLink("collection-ask", "Collection Ask")],
      }),
    ).toBe("Sign in required. Related: Collection Ask.");
  });

  it("when seeAlso links use faqSeeAlsoLink, href round-trips through hash parser", () => {
    const link = faqSeeAlsoLink("collection-ask", "Collection Ask");
    expect(parseFaqEntryIdFromQuestionHash(link.href)).toBe("collection-ask");
  });

  it("parses entry id from faq question hash anchors", () => {
    expect(
      parseFaqEntryIdFromQuestionHash(faqEntryHref("collection-ask")),
    ).toBe("collection-ask");
    expect(parseFaqEntryIdFromQuestionHash("")).toBeNull();
    expect(
      parseFaqEntryIdFromQuestionHash("#faq-crates-vs-playlists-question"),
    ).toBe("crates-vs-playlists");
    expect(parseFaqEntryIdFromQuestionHash("not-a-faq-hash")).toBeNull();
  });

  it("when seeAlso is absent, faqEntryFullPlainText returns answer body only", () => {
    expect(
      faqEntryFullPlainText({
        answerParts: [{ type: "text", text: "Body only." }],
      }),
    ).toBe("Body only.");
  });
});
