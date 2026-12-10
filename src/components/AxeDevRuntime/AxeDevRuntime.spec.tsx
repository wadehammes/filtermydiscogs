import { beforeEach, describe, expect, it } from "@jest/globals";
import { AxeDevRuntimePageObject } from "src/components/AxeDevRuntime/AxeDevRuntime.po";
import { resolveAxeDevEnabled } from "src/lib/axe/resolveAxeDevEnabled";
import { startAxeDevScanner } from "src/lib/axe/runAxeDevScanner.client";

jest.mock("src/lib/axe/resolveAxeDevEnabled");
jest.mock("src/lib/axe/runAxeDevScanner.client", () => ({
  startAxeDevScanner: jest.fn(() => jest.fn()),
}));

const mockResolveAxeDevEnabled = jest.mocked(resolveAxeDevEnabled);
const mockStartAxeDevScanner = jest.mocked(startAxeDevScanner);

let po: AxeDevRuntimePageObject;

describe("AxeDevRuntime", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    po = new AxeDevRuntimePageObject();
  });

  it("when axe dev is disabled, does not start the dev scanner", () => {
    mockResolveAxeDevEnabled.mockReturnValue(false);

    po.renderAxeDevRuntime();

    expect(mockStartAxeDevScanner).not.toHaveBeenCalled();
  });

  it("when axe dev is enabled, starts the DOM axe scanner with debounce", () => {
    mockResolveAxeDevEnabled.mockReturnValue(true);

    po.renderAxeDevRuntime();

    expect(mockStartAxeDevScanner).toHaveBeenCalledWith(1000);
  });
});
