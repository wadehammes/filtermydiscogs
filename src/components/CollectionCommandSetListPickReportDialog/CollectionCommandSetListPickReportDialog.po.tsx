import type { RenderResult } from "@testing-library/react";
import type { submitCollectionCommandSetListPickReport } from "src/lib/sentry/submitCollectionCommandSetListPickReport.client";
import {
  BasePageObject,
  type BasePageObjectProps,
} from "src/tests/BasePageObject.po";
import { collectionCommandSetListPreviewDisplayFactory } from "src/tests/factories/CollectionCommandSetListPreviewDisplay.factory";
import { collectionCommandSetListRecommendationFactory } from "src/tests/factories/CollectionCommandSetListRecommendation.factory";
import { getMockedExport } from "src/tests/mocks/getMockedExport";
import type { CollectionCommandSetListPickReportOpenRequest } from "src/utils/collectionCommandSetListPickReportDialogBridge";
import { render } from "test-utils";
import {
  CollectionCommandSetListPickReportPanelOverlay,
  type CollectionCommandSetListPickReportPanelOverlayProps,
} from "./CollectionCommandSetListPickReportDialog.component";

jest.mock(
  "src/lib/sentry/submitCollectionCommandSetListPickReport.client",
  () => ({
    submitCollectionCommandSetListPickReport: jest.fn(),
  }),
);

export const mockSubmitCollectionCommandSetListPickReport = getMockedExport<
  typeof submitCollectionCommandSetListPickReport
>(
  "src/lib/sentry/submitCollectionCommandSetListPickReport.client",
  "submitCollectionCommandSetListPickReport",
);

export type CollectionCommandSetListPickReportDialogRenderProps =
  Partial<CollectionCommandSetListPickReportPanelOverlayProps>;

export const buildCollectionCommandSetListPickReportRequest =
  (): CollectionCommandSetListPickReportOpenRequest => {
    const previewSetList =
      collectionCommandSetListRecommendationFactory.build();
    const row = collectionCommandSetListPreviewDisplayFactory.build().rows[0];
    if (!row) {
      throw new Error("expected preview row");
    }

    return {
      prompt: "ninety minute basement set",
      previewSetList,
      row,
    };
  };

export class CollectionCommandSetListPickReportDialogPageObject extends BasePageObject {
  public testId = "fmdCollectionCommandSetListPickReportDialog";

  constructor(props: BasePageObjectProps = {}) {
    super(props);
    jest.resetAllMocks();
  }

  private CollectionCommandSetListPickReportDialogElement(
    overrides: CollectionCommandSetListPickReportDialogRenderProps = {},
  ) {
    const request =
      overrides.request ?? buildCollectionCommandSetListPickReportRequest();

    return (
      <CollectionCommandSetListPickReportPanelOverlay
        defaultEmail={overrides.defaultEmail ?? "user@example.com"}
        defaultName={overrides.defaultName ?? "Ada"}
        request={request}
        onClose={overrides.onClose ?? jest.fn()}
      />
    );
  }

  renderCollectionCommandSetListPickReportDialog(
    overrides: CollectionCommandSetListPickReportDialogRenderProps = {},
  ): RenderResult {
    return render(
      this.CollectionCommandSetListPickReportDialogElement(overrides),
    );
  }
}
