import type { RenderResult } from "@testing-library/react";
import type { ComponentProps } from "react";
import { FaqAccordion } from "src/components/Faq/FaqAccordion.component";
import {
  BasePageObject,
  type BasePageObjectProps,
} from "src/tests/BasePageObject.po";
import { AppNavigationTestRoot } from "src/tests/mocks/setupMockAppNavigation.mock";
import { render } from "test-utils";

type FaqAccordionRenderProps = {
  entries: ComponentProps<typeof FaqAccordion>["entries"];
  initialUrl?: string;
};

export class FaqAccordionPageObject extends BasePageObject {
  constructor(props: BasePageObjectProps = {}) {
    super(props);
  }

  renderFaqAccordion = ({
    entries,
    initialUrl = "/faq",
  }: FaqAccordionRenderProps): RenderResult =>
    render(
      <AppNavigationTestRoot initialUrl={initialUrl}>
        <FaqAccordion entries={entries} />
      </AppNavigationTestRoot>,
    );
}
