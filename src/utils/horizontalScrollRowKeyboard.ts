export type HorizontalScrollRowKeyAction = "start" | "end" | "left" | "right";

export const resolveHorizontalScrollRowKeyAction = (
  key: string,
): HorizontalScrollRowKeyAction | null => {
  switch (key) {
    case "ArrowLeft":
      return "left";
    case "ArrowRight":
      return "right";
    case "Home":
      return "start";
    case "End":
      return "end";
    default:
      return null;
  }
};

export const applyHorizontalScrollRowKeyAction = (
  element: HTMLElement,
  action: HorizontalScrollRowKeyAction,
  stepPx = 48,
) => {
  switch (action) {
    case "left":
      element.scrollLeft -= stepPx;
      return;
    case "right":
      element.scrollLeft += stepPx;
      return;
    case "start":
      element.scrollLeft = 0;
      return;
    case "end":
      element.scrollLeft = element.scrollWidth;
      return;
    default:
      return;
  }
};
