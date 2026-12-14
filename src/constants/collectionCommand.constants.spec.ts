import { afterEach, describe, expect, it } from "@jest/globals";
import {
  DEFAULT_COLLECTION_COMMAND_SHORTCUT,
  DEFAULT_COLLECTION_COMMAND_SHORTCUT_DISPLAY,
} from "src/constants/collectionCommand.constants";
import { formatShortcutForDisplay } from "src/utils/keyboardShortcut";

describe("collectionCommand.constants", () => {
  const originalPlatformDescriptor = Object.getOwnPropertyDescriptor(
    global.navigator,
    "platform",
  );

  afterEach(() => {
    if (originalPlatformDescriptor) {
      Object.defineProperty(
        global.navigator,
        "platform",
        originalPlatformDescriptor,
      );
    }
  });

  it("when platform is Mac, DEFAULT_COLLECTION_COMMAND_SHORTCUT_DISPLAY matches formatShortcutForDisplay", () => {
    Object.defineProperty(global.navigator, "platform", {
      configurable: true,
      value: "MacIntel",
    });

    expect(formatShortcutForDisplay(DEFAULT_COLLECTION_COMMAND_SHORTCUT)).toBe(
      DEFAULT_COLLECTION_COMMAND_SHORTCUT_DISPLAY,
    );
  });
});
