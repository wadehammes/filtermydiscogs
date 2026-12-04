import type { RenderResult } from "@testing-library/react";
import { ModalToolbar } from "src/components/ModalToolbar/ModalToolbar.component";
import {
  BasePageObject,
  type BasePageObjectProps,
} from "src/tests/BasePageObject.po";
import { render } from "test-utils";
import {
  WorkspaceOverlayScrollModal,
  type WorkspaceOverlayScrollModalProps,
} from "./WorkspaceOverlayScrollModal.component";

const WORKSPACE_OVERLAY_SCROLL_MODAL_TEST_ID = "fmdWorkspaceOverlayScrollModal";

export class WorkspaceOverlayScrollModalPageObject extends BasePageObject {
  readonly testId = WORKSPACE_OVERLAY_SCROLL_MODAL_TEST_ID;

  constructor(props: BasePageObjectProps = {}) {
    super(props);
  }

  renderWorkspaceOverlayScrollModal(
    props: Partial<WorkspaceOverlayScrollModalProps> & { testId?: string } = {},
  ): RenderResult {
    const onClose = props.onClose ?? jest.fn();

    return render(
      <WorkspaceOverlayScrollModal
        {...props}
        isOpen={props.isOpen ?? true}
        onClose={onClose}
        testId={props.testId ?? WORKSPACE_OVERLAY_SCROLL_MODAL_TEST_ID}
        header={
          props.header ?? (
            <ModalToolbar
              onClose={onClose}
              title="Workspace modal"
              titleId="workspace-overlay-title"
            />
          )
        }
      >
        {props.children ?? <p>Body</p>}
      </WorkspaceOverlayScrollModal>,
    );
  }
}
