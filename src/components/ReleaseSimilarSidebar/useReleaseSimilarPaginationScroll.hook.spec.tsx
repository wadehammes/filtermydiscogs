import { afterEach, describe, expect, it } from "@jest/globals";
import { createRef, type RefObject } from "react";
import { useReleaseSimilarPaginationScroll } from "src/components/ReleaseSimilarSidebar/useReleaseSimilarPaginationScroll.hook";
import { renderHook } from "test-utils";

type SimilarPaginationScrollInput = {
  variant: "aside" | "inline";
  isLoading: boolean;
  similarPageIndex: number;
  similarReleaseCount: number;
  totalSimilarMatchCount: number;
  sectionRef: RefObject<HTMLElement | null>;
  listRef: RefObject<HTMLDivElement | null>;
};

const linkOffsetParent = (child: HTMLElement, parent: HTMLElement): void => {
  Object.defineProperty(child, "offsetParent", {
    configurable: true,
    get: () => parent,
  });
};

const renderPaginationScroll = ({
  list,
  section,
  ...overrides
}: Partial<SimilarPaginationScrollInput> & {
  list: HTMLDivElement;
  section: HTMLElement;
}) => {
  const listRef = createRef<HTMLDivElement>();
  const sectionRef = createRef<HTMLElement>();
  listRef.current = list;
  sectionRef.current = section;

  const initialProps: SimilarPaginationScrollInput = {
    variant: "aside",
    isLoading: false,
    similarPageIndex: 0,
    similarReleaseCount: 0,
    totalSimilarMatchCount: 12,
    listRef,
    sectionRef,
    ...overrides,
  };

  return {
    ...renderHook(
      (props: SimilarPaginationScrollInput) =>
        useReleaseSimilarPaginationScroll(props),
      { initialProps },
    ),
    initialProps,
  };
};

const mountInlineSimilarSection = () => {
  const modal = document.createElement("div");
  modal.setAttribute("data-testid", "fmdReleaseModal");

  const scrollParent = document.createElement("div");
  scrollParent.setAttribute("data-fmd-scroll-modal-content", "");
  Object.defineProperty(scrollParent, "scrollTop", {
    configurable: true,
    value: 900,
    writable: true,
  });
  modal.appendChild(scrollParent);
  document.body.appendChild(modal);

  const section = document.createElement("section");
  Object.defineProperty(section, "offsetTop", {
    configurable: true,
    value: 700,
  });
  scrollParent.appendChild(section);

  const scrollTarget = document.createElement("div");
  scrollTarget.setAttribute("data-fmd-release-similar-scroll-target", "");
  Object.defineProperty(scrollTarget, "offsetTop", {
    configurable: true,
    value: 0,
  });
  section.appendChild(scrollTarget);
  linkOffsetParent(scrollTarget, section);
  linkOffsetParent(section, scrollParent);

  const list = document.createElement("div");
  list.scrollTop = 240;

  return { list, scrollParent, section };
};

describe("useReleaseSimilarPaginationScroll", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("when the aside page changes while similar matches remain, scrolls the list to the top", () => {
    const list = document.createElement("div");
    list.scrollTop = 240;
    const section = document.createElement("section");
    const rendered = renderPaginationScroll({
      list,
      section,
      similarReleaseCount: 0,
      totalSimilarMatchCount: 12,
    });

    expect(list.scrollTop).toBe(240);

    rendered.rerender({
      ...rendered.initialProps,
      similarPageIndex: 1,
    });

    expect(list.scrollTop).toBe(0);
  });

  it("when the aside page changes and the sidebar should stay unmounted, keeps the list scroll offset", () => {
    const list = document.createElement("div");
    list.scrollTop = 240;
    const section = document.createElement("section");
    const rendered = renderPaginationScroll({
      list,
      section,
      isLoading: false,
      similarReleaseCount: 0,
      totalSimilarMatchCount: 0,
    });

    rendered.rerender({
      ...rendered.initialProps,
      similarPageIndex: 1,
    });

    expect(list.scrollTop).toBe(240);
  });

  it("when the inline page changes while similar matches remain, scrolls the modal to the similar section", () => {
    const { list, scrollParent, section } = mountInlineSimilarSection();
    const rendered = renderPaginationScroll({
      list,
      section,
      variant: "inline",
      totalSimilarMatchCount: 12,
    });

    rendered.rerender({
      ...rendered.initialProps,
      similarPageIndex: 1,
    });

    expect(scrollParent.scrollTop).toBe(700);
  });
});
