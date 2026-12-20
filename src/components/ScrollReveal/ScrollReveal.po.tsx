import type { RenderResult } from "@testing-library/react";
import type { ComponentProps, ReactNode } from "react";
import {
  BasePageObject,
  type BasePageObjectProps,
} from "src/tests/BasePageObject.po";
import { render } from "test-utils";
import {
  ScrollReveal,
  ScrollRevealBar,
  ScrollRevealItem,
  ScrollRevealOnce,
  TickerNumber,
} from "./ScrollReveal.component";

export type ScrollRevealRenderProps = Partial<
  ComponentProps<typeof ScrollReveal>
> & {
  children?: ReactNode;
};

export type ScrollRevealOnceRenderProps = Partial<
  ComponentProps<typeof ScrollRevealOnce>
> & {
  children?: ReactNode;
};

export type TickerNumberRenderProps = Partial<
  ComponentProps<typeof TickerNumber>
>;

export class ScrollRevealPageObject extends BasePageObject {
  public testId = "fmdScrollReveal";
  public onceTestId = "fmdScrollRevealOnce";
  public itemTestId = "fmdScrollRevealItem";
  public tickerTestId = "fmdTickerNumber";

  constructor(props: BasePageObjectProps = {}) {
    super(props);
  }

  private ScrollRevealElement(overrides: ScrollRevealRenderProps = {}) {
    const { children = "Scroll reveal", ...rest } = overrides;

    return (
      <ScrollReveal data-testid={this.testId} {...rest}>
        {children}
      </ScrollReveal>
    );
  }

  private ScrollRevealOnceElement(overrides: ScrollRevealOnceRenderProps = {}) {
    const { children = "Once content", ...rest } = overrides;

    return (
      <ScrollRevealOnce data-testid={this.onceTestId} {...rest}>
        {children}
      </ScrollRevealOnce>
    );
  }

  private ScrollRevealItemElement(
    overrides: Partial<ComponentProps<typeof ScrollRevealItem>> = {},
  ) {
    const { children = "Stagger item", ...rest } = overrides;

    return (
      <ScrollRevealItem data-testid={this.itemTestId} {...rest}>
        {children}
      </ScrollRevealItem>
    );
  }

  renderScrollReveal(overrides: ScrollRevealRenderProps = {}): RenderResult {
    return render(this.ScrollRevealElement(overrides));
  }

  rerenderScrollReveal(
    rerender: RenderResult["rerender"],
    overrides: ScrollRevealRenderProps = {},
  ): void {
    rerender(this.ScrollRevealElement(overrides));
  }

  renderScrollRevealOnce(
    overrides: ScrollRevealOnceRenderProps = {},
  ): RenderResult {
    return render(this.ScrollRevealOnceElement(overrides));
  }

  rerenderScrollRevealOnce(
    rerender: RenderResult["rerender"],
    overrides: ScrollRevealOnceRenderProps = {},
  ): void {
    rerender(this.ScrollRevealOnceElement(overrides));
  }

  renderScrollRevealItem(
    overrides: Partial<ComponentProps<typeof ScrollRevealItem>> = {},
  ): RenderResult {
    return render(this.ScrollRevealItemElement(overrides));
  }

  private ScrollRevealBarElement(
    overrides: Partial<ComponentProps<typeof ScrollRevealBar>> = {},
  ) {
    return <ScrollRevealBar width="72%" {...overrides} />;
  }

  renderScrollRevealBar(
    overrides: Partial<ComponentProps<typeof ScrollRevealBar>> = {},
  ): RenderResult {
    return render(this.ScrollRevealBarElement(overrides));
  }

  renderTickerNumber(overrides: TickerNumberRenderProps = {}): RenderResult {
    return render(
      <TickerNumber
        data-testid={this.tickerTestId}
        value={1200}
        {...overrides}
      />,
    );
  }

  renderTickerInsideScrollReveal(
    scrollRevealOverrides: ScrollRevealRenderProps = {},
    tickerOverrides: TickerNumberRenderProps = {},
  ): RenderResult {
    return render(
      <ScrollReveal data-testid={this.testId} {...scrollRevealOverrides}>
        <TickerNumber
          data-testid={this.tickerTestId}
          value={42}
          {...tickerOverrides}
        />
      </ScrollReveal>,
    );
  }
}
