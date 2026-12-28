import type { RenderResult } from "@testing-library/react";
import {
  BasePageObject,
  type BasePageObjectProps,
} from "src/tests/BasePageObject.po";
import { definedProps } from "src/utils/definedProps";
import { render } from "test-utils";
import {
  CollapsibleDisclosure,
  type CollapsibleDisclosureProps,
} from "./CollapsibleDisclosure.component";

export type CollapsibleDisclosureRenderProps = Pick<
  CollapsibleDisclosureProps,
  "children" | "defaultOpen" | "headingId" | "title"
>;

export class CollapsibleDisclosurePageObject extends BasePageObject {
  public testId = "fmdCollapsibleDisclosure";

  constructor(props: BasePageObjectProps = {}) {
    super(props);
    jest.resetAllMocks();
  }

  private CollapsibleDisclosureElement(
    overrides: Partial<CollapsibleDisclosureRenderProps> = {},
  ) {
    const {
      children = "Panel body",
      defaultOpen,
      headingId = "disclosure-heading",
      title = "Summary",
    } = overrides;

    return (
      <CollapsibleDisclosure
        headingId={headingId}
        title={title}
        {...definedProps({ defaultOpen })}
      >
        {children}
      </CollapsibleDisclosure>
    );
  }

  renderCollapsibleDisclosure(
    overrides: Partial<CollapsibleDisclosureRenderProps> = {},
  ): RenderResult {
    return render(this.CollapsibleDisclosureElement(overrides));
  }

  rerenderCollapsibleDisclosure(
    rerender: RenderResult["rerender"],
    overrides: Partial<CollapsibleDisclosureRenderProps> = {},
  ): void {
    rerender(this.CollapsibleDisclosureElement(overrides));
  }
}
