import { beforeEach, describe, expect, it } from "@jest/globals";
import { WHATS_NEW_OPEN_AFTER_RELOAD_SESSION_KEY } from "src/constants/whatsNew.constants";
import {
  clearWhatsNewOpenAfterReloadIntent,
  hasWhatsNewOpenAfterReloadIntent,
  markWhatsNewOpenAfterReload,
} from "src/utils/whatsNewDeployIntent";

describe("whatsNewDeployIntent", () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it("when markWhatsNewOpenAfterReload runs, hasWhatsNewOpenAfterReloadIntent is true", () => {
    markWhatsNewOpenAfterReload();

    expect(
      sessionStorage.getItem(WHATS_NEW_OPEN_AFTER_RELOAD_SESSION_KEY),
    ).toBe("1");
    expect(hasWhatsNewOpenAfterReloadIntent()).toBe(true);
  });

  it("when nothing was stored, hasWhatsNewOpenAfterReloadIntent is false", () => {
    expect(hasWhatsNewOpenAfterReloadIntent()).toBe(false);
  });

  it("when clearWhatsNewOpenAfterReloadIntent runs, the reload intent is removed", () => {
    markWhatsNewOpenAfterReload();

    clearWhatsNewOpenAfterReloadIntent();

    expect(hasWhatsNewOpenAfterReloadIntent()).toBe(false);
  });
});
