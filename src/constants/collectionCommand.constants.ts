export const COLLECTION_COMMAND_PROMPT_MAX_LENGTH = 500;

export const COLLECTION_COMMAND_PROMPT_HISTORY_MAX = 15;

export const DEFAULT_COLLECTION_COMMAND_SHORTCUT = "mod+shift+k";

export const COLLECTION_COMMAND_AI_MODEL_ENV = "COLLECTION_COMMAND_AI_MODEL";

export const COLLECTION_COMMAND_GATEWAY_KEY_ENV = "AI_GATEWAY_API_KEY";

export const DEFAULT_COLLECTION_COMMAND_AI_MODEL = "openai/gpt-4o-mini";

export const COLLECTION_COMMAND_REPORT_ISSUE_LABEL = "Report command issue";

export const COLLECTION_COMMAND_REPORT_PICK_LABEL = "Report pick";

export const COLLECTION_COMMAND_FEEDBACK_SENTRY_DELIVERY_FAILED_MESSAGE = (
  feedbackId: string,
): string =>
  `Your report was saved (id ${feedbackId}), but we could not deliver it to error tracking. Try again or contact support if it keeps happening.`;

export const COLLECTION_COMMAND_CHIP_LABEL = "Ask";

export const COLLECTION_COMMAND_BETA_CHIP_LABEL = "Beta";

export const COLLECTION_COMMAND_BETA_CHIP_TOOLTIP =
  "Collection Ask is in beta. We're still training the model to get smarter about your collection. If a result looks off, use Report command issue in the footer.";

export const COLLECTION_COMMAND_BETA_CHIP_ARIA_LABEL =
  "Beta. Collection Ask is still improving. Report inaccuracies with Report command issue.";

export const COLLECTION_COMMAND_CLEAR_RECENT_LABEL = "Clear recent";

export const COLLECTION_COMMAND_START_OVER_LABEL = "Start over";

export const COLLECTION_COMMAND_CREATE_CRATE_PROGRESS_CREATING =
  "Creating crate…";

export const COLLECTION_COMMAND_INPUT_PLACEHOLDER =
  "Ask about your collection…";

export const COLLECTION_COMMAND_OPEN_TOOLTIP_LEDE = "Ask about your collection";

export const COLLECTION_COMMAND_EXAMPLE_PROMPT_MAX_LENGTH = 72;

export const COLLECTION_COMMAND_EXAMPLE_SET_LIST_STYLE_FALLBACK =
  "minimal and dub techno";

export const COLLECTION_COMMAND_EXAMPLE_PROMPTS_FALLBACK = [
  "Show me House AND Disco releases from the 2010s",
  'Save a view named "Sunday spins"',
  `I'm DJing a club, I want ${COLLECTION_COMMAND_EXAMPLE_SET_LIST_STYLE_FALLBACK}, dark and groovy`,
] as const;
