export const COLLECTION_COMMAND_PROMPT_MAX_LENGTH = 500;

export const COLLECTION_COMMAND_PROMPT_HISTORY_MAX = 15;

export const DEFAULT_COLLECTION_COMMAND_SHORTCUT = "mod+shift+k";

export const DEFAULT_COLLECTION_COMMAND_SHORTCUT_DISPLAY = "⌘⇧K";

export const COLLECTION_COMMAND_AI_MODEL_ENV = "COLLECTION_COMMAND_AI_MODEL";

export const COLLECTION_COMMAND_SET_LIST_AI_MODEL_ENV =
  "COLLECTION_COMMAND_SET_LIST_AI_MODEL";

export const COLLECTION_COMMAND_AI_MODEL_FALLBACKS_ENV =
  "COLLECTION_COMMAND_AI_MODEL_FALLBACKS";

export const COLLECTION_COMMAND_SET_LIST_AI_MODEL_FALLBACKS_ENV =
  "COLLECTION_COMMAND_SET_LIST_AI_MODEL_FALLBACKS";

export const COLLECTION_COMMAND_GATEWAY_KEY_ENV = "AI_GATEWAY_API_KEY";

export const COLLECTION_COMMAND_GATEWAY_DEBUG_ENV =
  "COLLECTION_COMMAND_GATEWAY_DEBUG";

export type CollectionCommandGatewayOperation =
  "mode-classify" | "filter-interpret" | "set-list";

export const DEFAULT_COLLECTION_COMMAND_AI_MODEL = "openai/gpt-4o-mini";

export const DEFAULT_COLLECTION_COMMAND_SET_LIST_AI_MODEL =
  "openai/gpt-4.1-mini";

export const COLLECTION_COMMAND_REPORT_ISSUE_LABEL = "Report command issue";

export const COLLECTION_COMMAND_REPORT_PICK_LABEL = "Report pick";

export const COLLECTION_COMMAND_SET_LIST_PICK_REPORT_TRAINING_NOTE =
  "Saved with your prompt, this set, and the model's rationale. I use reports to tune Ask for briefs like yours.";

export const COLLECTION_COMMAND_FEEDBACK_SENTRY_DELIVERY_FAILED_MESSAGE = (
  feedbackId: string,
): string =>
  `Your report was saved (id ${feedbackId}), but we could not deliver it to error tracking. Try again or contact support if it keeps happening.`;

export const COLLECTION_COMMAND_CHIP_LABEL = "Ask";

export const COLLECTION_COMMAND_BETA_CHIP_LABEL = "Beta";

export const COLLECTION_COMMAND_BETA_CHIP_TOOLTIP =
  "Collection Ask is in beta. Reports train Ask on your collection. Wrong filters: Report command issue in the footer. Wrong set-list pick: Report pick on that row.";

export const COLLECTION_COMMAND_BETA_CHIP_ARIA_LABEL =
  "Beta. Collection Ask is still improving. Report command issue or Report pick on a set-list row.";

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
