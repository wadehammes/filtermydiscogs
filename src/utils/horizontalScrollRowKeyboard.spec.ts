import { describe, expect, it } from "@jest/globals";
import {
  applyHorizontalScrollRowKeyAction,
  resolveHorizontalScrollRowKeyAction,
} from "src/utils/horizontalScrollRowKeyboard";

describe("horizontalScrollRowKeyboard", () => {
  it("maps arrow and home/end keys to scroll actions", () => {
    expect(resolveHorizontalScrollRowKeyAction("ArrowLeft")).toBe("left");
    expect(resolveHorizontalScrollRowKeyAction("ArrowRight")).toBe("right");
    expect(resolveHorizontalScrollRowKeyAction("Home")).toBe("start");
    expect(resolveHorizontalScrollRowKeyAction("End")).toBe("end");
    expect(resolveHorizontalScrollRowKeyAction("Enter")).toBeNull();
  });

  it("applies scroll offsets from keyboard actions", () => {
    const element = {
      scrollLeft: 100,
      scrollWidth: 400,
    } as HTMLElement;

    applyHorizontalScrollRowKeyAction(element, "left", 40);
    expect(element.scrollLeft).toBe(60);

    applyHorizontalScrollRowKeyAction(element, "right", 40);
    expect(element.scrollLeft).toBe(100);

    applyHorizontalScrollRowKeyAction(element, "start");
    expect(element.scrollLeft).toBe(0);

    applyHorizontalScrollRowKeyAction(element, "end");
    expect(element.scrollLeft).toBe(400);
  });
});
