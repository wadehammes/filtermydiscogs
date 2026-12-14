import { beforeEach, describe, expect, it } from "@jest/globals";
import { FaqAccordionPageObject } from "src/components/Faq/FaqAccordion.po";
import { faqEntryQuestionId } from "src/constants/faqAnswerShape.constants";
import { siteFaqEntryFactory } from "src/tests/factories/SiteFaqEntry.factory";
import { screen } from "test-utils";

let po: FaqAccordionPageObject;

describe("FaqAccordion", () => {
  beforeEach(() => {
    po = new FaqAccordionPageObject();
  });

  it("when the server passes entries, exposes disclosure triggers with stable question heading ids", () => {
    const entry = siteFaqEntryFactory.build({
      id: "sample",
      question: "Sample question?",
      answer: "Sample answer.",
      answerParts: [{ type: "text", text: "Sample answer." }],
    });

    po.renderFaqAccordion({ entries: [entry] });

    expect(
      screen.getByRole("button", { name: entry.question }),
    ).toHaveAttribute("id", faqEntryQuestionId(entry.id));
  });
});
