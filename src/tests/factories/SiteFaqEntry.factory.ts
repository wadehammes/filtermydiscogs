import { faker } from "@faker-js/faker";
import type { SiteFaqEntry } from "src/constants/faq.constants";
import { faqAnswerPlainText } from "src/constants/faqAnswerShape.constants";
import { BaseFactory } from "src/tests/factories/BaseFactory";
import { mergeFactoryAttributes } from "src/tests/factories/mergeFactoryAttributes";
import type { KeysMatch } from "src/types/KeysMatch";

type SiteFaqEntryFactoryOptions = Record<string, never>;

class SiteFaqEntryFactory extends BaseFactory<
  SiteFaqEntry,
  SiteFaqEntryFactoryOptions
> {
  build(
    attributes?: Partial<SiteFaqEntry>,
    _options?: SiteFaqEntryFactoryOptions,
  ): SiteFaqEntry {
    const answerParts = attributes?.answerParts ?? [
      { type: "text" as const, text: faker.lorem.sentence() },
    ];

    const instance = {
      id: faker.string.alphanumeric(8),
      question: faker.lorem.sentence().replace(/\.$/, "?"),
      answerParts,
      answer: faqAnswerPlainText(answerParts),
    } satisfies SiteFaqEntry;

    const factoryBuilt = mergeFactoryAttributes(instance, attributes);

    const _allKeysMustBeInTheInstance: KeysMatch<
      Pick<SiteFaqEntry, "id" | "question" | "answerParts" | "answer">,
      typeof instance
    > = undefined;

    return factoryBuilt;
  }
}

export const siteFaqEntryFactory = new SiteFaqEntryFactory();
