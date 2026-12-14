import { describe, expect, it } from "@jest/globals";
import { FaqAccordion } from "src/components/Faq/FaqAccordion.component";
import type { SiteFaqEntry } from "src/constants/faq.constants";
import { faqEntryQuestionId } from "src/constants/faqAnswerShape.constants";
import { AppNavigationTestRoot } from "src/tests/mocks/setupMockAppNavigation.mock";
import { render, screen } from "test-utils";

const sampleFaqEntry: SiteFaqEntry = {
  id: "sample",
  question: "Sample question?",
  answer: "Sample answer.",
  answerParts: [{ type: "text", text: "Sample answer." }],
};

describe("FaqAccordion", () => {
  it("when entries are passed from the server, renders questions with stable heading ids", () => {
    render(
      <AppNavigationTestRoot initialUrl="/faq">
        <FaqAccordion entries={[sampleFaqEntry]} />
      </AppNavigationTestRoot>,
    );

    expect(
      screen.getByRole("button", { name: sampleFaqEntry.question }),
    ).toHaveAttribute("id", faqEntryQuestionId(sampleFaqEntry.id));
  });
});
