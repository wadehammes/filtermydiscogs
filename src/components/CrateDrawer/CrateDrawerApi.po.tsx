import { api } from "src/api/urls";
import { setupCrateDrawerTests } from "src/components/CrateDrawer/crateDrawerTestSetup";

jest.mock("src/api/urls");

export const crateDrawerMockApi = jest.mocked(api);

export const setupCrateDrawerApiMocks = (): void => {
  setupCrateDrawerTests(crateDrawerMockApi);
};
