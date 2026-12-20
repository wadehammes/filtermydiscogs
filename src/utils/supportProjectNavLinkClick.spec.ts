import { describe, expect, it, jest } from "@jest/globals";
import {
  isModifiedPrimaryClick,
  runSupportProjectNavLinkSamePathNavigation,
} from "src/utils/supportProjectNavLinkClick";

describe("supportProjectNavLinkClick", () => {
  it("when the click is modified, skips same-path navigation", () => {
    const preventDefault = jest.fn();
    const push = jest.fn();

    runSupportProjectNavLinkSamePathNavigation({
      currentPathname: "/settings",
      targetHref: "/settings?section=support",
      event: {
        button: 0,
        metaKey: true,
        ctrlKey: false,
        shiftKey: false,
        altKey: false,
        defaultPrevented: false,
        preventDefault,
      },
      push,
    });

    expect(preventDefault).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
  });

  it("when pathname matches without a hash, pushes the full target href", () => {
    const preventDefault = jest.fn();
    const push = jest.fn();

    runSupportProjectNavLinkSamePathNavigation({
      currentPathname: "/settings",
      targetHref: "/settings?section=support",
      event: {
        button: 0,
        metaKey: false,
        ctrlKey: false,
        shiftKey: false,
        altKey: false,
        defaultPrevented: false,
        preventDefault,
      },
      push,
    });

    expect(preventDefault).toHaveBeenCalled();
    expect(push).toHaveBeenCalledWith("/settings?section=support");
  });

  it("when pathname matches with a hash, scrolls to the hash instead of pushing", () => {
    const preventDefault = jest.fn();
    const push = jest.fn();
    const scrollToHash = jest.fn();

    runSupportProjectNavLinkSamePathNavigation({
      currentPathname: "/about",
      targetHref: "/about#support",
      event: {
        button: 0,
        metaKey: false,
        ctrlKey: false,
        shiftKey: false,
        altKey: false,
        defaultPrevented: false,
        preventDefault,
      },
      push,
      scrollToHash,
    });

    expect(preventDefault).toHaveBeenCalled();
    expect(scrollToHash).toHaveBeenCalledWith(
      expect.objectContaining({
        href: "/about#support",
        currentPathname: "/about",
      }),
    );
    expect(push).not.toHaveBeenCalled();
  });

  it("when pathname differs, does not navigate", () => {
    const preventDefault = jest.fn();
    const push = jest.fn();

    runSupportProjectNavLinkSamePathNavigation({
      currentPathname: "/collection",
      targetHref: "/settings?section=support",
      event: {
        button: 0,
        metaKey: false,
        ctrlKey: false,
        shiftKey: false,
        altKey: false,
        defaultPrevented: false,
        preventDefault,
      },
      push,
    });

    expect(preventDefault).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
  });

  it("when button is not primary, treats the click as modified", () => {
    expect(
      isModifiedPrimaryClick({
        button: 1,
        metaKey: false,
        ctrlKey: false,
        shiftKey: false,
        altKey: false,
      }),
    ).toBe(true);
  });
});
