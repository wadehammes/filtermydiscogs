import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import type { Attachment } from "@sentry/core";
import userEvent from "@testing-library/user-event";
import dialogStyles from "src/components/AppDialog/AppDialog.module.css";
import { SentryUserFeedbackDialogHost } from "src/components/SentryUserFeedbackDialog/SentryUserFeedbackDialog.component";
import { SentryUserFeedbackDialogPageObject } from "src/components/SentryUserFeedbackDialog/SentryUserFeedbackDialog.po";
import {
  SENTRY_USER_FEEDBACK_ADD_SCREENSHOT_LABEL,
  SENTRY_USER_FEEDBACK_CHOOSE_IMAGE_LABEL,
} from "src/constants/sentryUserFeedbackForm.constants";
import type { SentryUserFeedbackFormValues } from "src/lib/validation/sentryUserFeedback.schemas";
import portalStyles from "src/styles/modules/base-ui-portal.module.css";
import { openSentryUserFeedbackDialog } from "src/utils/sentryUserFeedbackDialogBridge";
import { render, screen, waitFor } from "test-utils";

jest.mock("src/lib/sentry/submitCollectionCommandUserReport.client", () => ({
  submitCollectionCommandUserReport: jest.fn(async () => true),
}));

let po: SentryUserFeedbackDialogPageObject;

const mockSubmitFeedback = () =>
  jest.fn<
    (
      values: SentryUserFeedbackFormValues,
      screenshot?: Attachment,
    ) => Promise<boolean>
  >(async () => false);

describe("SentryUserFeedbackDialog", () => {
  beforeEach(() => {
    po = new SentryUserFeedbackDialogPageObject();
    jest.clearAllMocks();
  });

  it("when Send bug report is submitted with a message, forwards feedback and closes", async () => {
    const user = userEvent.setup();
    const onSubmitFeedback = jest.fn<
      (
        values: SentryUserFeedbackFormValues,
        screenshot?: Attachment,
      ) => Promise<boolean>
    >(async () => true);
    const onClose = jest.fn();

    po.renderSentryUserFeedbackDialog({ onClose, onSubmitFeedback });

    await user.type(
      screen.getByLabelText("What went wrong?"),
      "Filters stopped updating",
    );
    await user.click(screen.getByRole("button", { name: "Send bug report" }));

    expect(onSubmitFeedback).toHaveBeenCalledWith(
      {
        message: "Filters stopped updating",
        name: "",
        email: "",
      },
      undefined,
    );
    await waitFor(() => {
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  it("when Send bug report is clicked without a message, shows validation", async () => {
    const user = userEvent.setup();

    po.renderSentryUserFeedbackDialog({
      onClose: jest.fn(),
      onSubmitFeedback: mockSubmitFeedback(),
    });

    await user.click(screen.getByRole("button", { name: "Send bug report" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Describe what went wrong",
    );
  });

  it("when screen capture is unavailable, shows upload only", () => {
    po.renderSentryUserFeedbackDialog({ screenshotCaptureSupported: false });

    expect(
      screen.queryByRole("button", {
        name: SENTRY_USER_FEEDBACK_ADD_SCREENSHOT_LABEL,
      }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: SENTRY_USER_FEEDBACK_CHOOSE_IMAGE_LABEL,
      }),
    ).toBeInTheDocument();
  });

  it("when a screenshot is attached and submitted, forwards the attachment", async () => {
    const user = userEvent.setup();
    const onSubmitFeedback = mockSubmitFeedback();
    const screenshot = {
      data: new Uint8Array([1, 2, 3]),
      filename: "screenshot.png",
      contentType: "image/png",
    };
    const onCaptureScreenshot = jest.fn(async () => screenshot);

    po.renderSentryUserFeedbackDialog({
      onSubmitFeedback,
      onClose: jest.fn(),
      onCaptureScreenshot,
      screenshotCaptureSupported: true,
    });

    await user.click(
      screen.getByRole("button", {
        name: SENTRY_USER_FEEDBACK_ADD_SCREENSHOT_LABEL,
      }),
    );

    await waitFor(() => {
      expect(onCaptureScreenshot).toHaveBeenCalledTimes(1);
    });

    expect(
      screen.getByRole("img", { name: "Screenshot preview" }),
    ).toBeInTheDocument();

    await user.type(screen.getByLabelText("What went wrong?"), "Layout bug");
    await user.click(screen.getByRole("button", { name: "Send bug report" }));

    expect(onSubmitFeedback).toHaveBeenCalledWith(
      {
        message: "Layout bug",
        name: "",
        email: "",
      },
      screenshot,
    );
  });

  it("when the playback overlay portal is mounted, renders on document.body above the bottom drawer", () => {
    po.renderSentryUserFeedbackDialogInPlaybackShell();

    const dialog = screen.getByTestId(po.testId);
    const portal = screen.getByTestId("fmdPlaybackOverlayPortal");

    expect(portal).not.toContainElement(dialog);
    expect(dialog).toHaveClass(dialogStyles.popupAboveDrawer);
    expect(screen.getByTestId(`${po.testId}-backdrop`)).toHaveClass(
      portalStyles.backdropAboveDrawer,
    );
  });

  it("shows collection command context with issue radios and an empty details field", async () => {
    po.renderSentryUserFeedbackDialog({
      open: true,
      collectionCommandContext: {
        prompt: "jazz on vinyl",
        feedbackMode: "filter",
        outputSnapshot: { version: 1, matchCount: 4, facts: [] },
        preview: { matchCount: 4, facts: [] },
      },
      onClose: jest.fn(),
      onSubmitFeedback: mockSubmitFeedback(),
    });

    expect(screen.getByText("jazz on vinyl")).toBeInTheDocument();
    expect(screen.getByLabelText("Details (optional)")).toHaveValue("");
    expect(
      screen.getByRole("radio", {
        name: "Preview count or facts look wrong",
      }),
    ).toBeInTheDocument();
  });

  it("prefills the message field when defaultMessage is provided", async () => {
    po.renderSentryUserFeedbackDialog({
      open: true,
      defaultMessage: "Steps fail on mobile",
      onClose: jest.fn(),
      onSubmitFeedback: mockSubmitFeedback(),
    });

    expect(await screen.findByLabelText("What went wrong?")).toHaveValue(
      "Steps fail on mobile",
    );
  });

  it("when dialog closes and reopens, clears the message field", async () => {
    const user = userEvent.setup();
    const { rerender } = po.renderSentryUserFeedbackDialog({
      open: true,
      onClose: jest.fn(),
      onSubmitFeedback: mockSubmitFeedback(),
    });

    await user.type(screen.getByLabelText("What went wrong?"), "Stale state");

    po.rerenderSentryUserFeedbackDialog(rerender, { open: false });
    po.rerenderSentryUserFeedbackDialog(rerender, { open: true });

    expect(screen.getByLabelText("What went wrong?")).toHaveValue("");
  });
});

describe("SentryUserFeedbackDialogHost", () => {
  it("opens the dialog when the feedback bridge fires", async () => {
    render(<SentryUserFeedbackDialogHost />);

    openSentryUserFeedbackDialog({ defaultMessage: "Broken filter" });

    expect(await screen.findByLabelText("What went wrong?")).toHaveValue(
      "Broken filter",
    );
  });
});
