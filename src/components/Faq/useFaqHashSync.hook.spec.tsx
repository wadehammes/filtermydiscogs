import { beforeEach, describe, expect, it } from "@jest/globals";
import { act, renderHook } from "test-utils";
import { useFaqHashSync } from "./useFaqHashSync.hook";

describe("useFaqHashSync", () => {
  beforeEach(() => {
    window.location.hash = "";
  });

  it("when the URL hash targets a FAQ question, opens that entry", () => {
    window.location.hash = "#faq-collection-ask-question";

    const { result } = renderHook(() => useFaqHashSync());

    expect(result.current.openEntryIds.has("collection-ask")).toBe(true);
    expect(result.current.hashHighlightEntryId).toBe("collection-ask");
  });

  it("when the hash changes, opens the matching entry", () => {
    const { result } = renderHook(() => useFaqHashSync());

    act(() => {
      window.location.hash = "#faq-crates-vs-playlists-question";
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    });

    expect(result.current.openEntryIds.has("crates-vs-playlists")).toBe(true);
  });

  it("when setEntryOpen closes an entry, removes it from openEntryIds", () => {
    window.location.hash = "#faq-collection-ask-question";
    const { result } = renderHook(() => useFaqHashSync());

    act(() => {
      result.current.setEntryOpen("collection-ask", false);
    });

    expect(result.current.openEntryIds.has("collection-ask")).toBe(false);
  });

  it("when syncFromWindowHash runs with a matching hash, adds that entry to openEntryIds", () => {
    const { result } = renderHook(() => useFaqHashSync());

    act(() => {
      window.location.hash = "#faq-public-sharing-question";
      result.current.syncFromWindowHash();
    });

    expect(result.current.openEntryIds.has("public-sharing")).toBe(true);
  });

  it("when the hash does not match a FAQ question id, leaves openEntryIds unchanged", () => {
    const { result } = renderHook(() => useFaqHashSync());

    act(() => {
      window.location.hash = "#unrelated";
      result.current.syncFromWindowHash();
    });

    expect(result.current.openEntryIds.size).toBe(0);
    expect(result.current.hashHighlightEntryId).toBeNull();
  });
});
