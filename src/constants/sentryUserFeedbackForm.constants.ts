export const SENTRY_USER_FEEDBACK_MESSAGE_MAX_LENGTH = 5000;

export const SENTRY_USER_FEEDBACK_SOURCE_TAG = "user_menu" as const;

export const SENTRY_PLAYBACK_SKIP_FEEDBACK_SOURCE_TAG =
  "playback_skip_report" as const;

export const SENTRY_COLLECTION_COMMAND_FEEDBACK_SOURCE_TAG =
  "collection_command" as const;

export const SENTRY_COLLECTION_COMMAND_SET_LIST_PICK_FEEDBACK_SOURCE_TAG =
  "collection_command_set_list_pick" as const;

export const SENTRY_USER_FEEDBACK_SCREENSHOT_MAX_BYTES = 5 * 1024 * 1024;

export const SENTRY_USER_FEEDBACK_ADD_SCREENSHOT_LABEL = "Add a screenshot";

export const SENTRY_USER_FEEDBACK_REMOVE_SCREENSHOT_LABEL = "Remove screenshot";

export const SENTRY_USER_FEEDBACK_UPLOAD_IMAGE_LABEL = "Screenshot (optional)";

export const SENTRY_USER_FEEDBACK_CHOOSE_IMAGE_LABEL = "Choose image";

export const SENTRY_USER_FEEDBACK_UPLOAD_IMAGE_HINT =
  "PNG, JPEG, or WebP · 5 MB max";

export const SENTRY_USER_FEEDBACK_SCREENSHOT_FILENAME = "screenshot.png";

export const SENTRY_USER_FEEDBACK_DIALOG_DESCRIPTION =
  "What went wrong, plus an optional screenshot. Session replay may be included when enabled.";

export const SENTRY_USER_FEEDBACK_SUCCESS_TOAST_MESSAGE =
  "Thanks. Your bug report was sent.";

export const SENTRY_CLIENT_DELIVERY_FAILED_TOAST_MESSAGE =
  "Could not send your report. Check your connection or try again.";
