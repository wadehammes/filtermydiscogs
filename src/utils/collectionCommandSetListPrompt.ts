const COLLECTION_COMMAND_SET_LIST_PROMPT_PATTERN =
  /\b(?:dj\s+set|set\s+list|setlist|gig\b|warm[- ]?up|progression|crowd|venue|peak\s+time|\d+\s*(?:min|minute|hour|hr)\s+set)\b/i;

const COLLECTION_COMMAND_SET_LIST_EXPLICIT_PATTERN =
  /\b(?:recommend\s+a\s+set|build\s+a\s+set|curate\s+a\s+set|crate\s+for\s+a)\b/i;

const COLLECTION_COMMAND_SET_LIST_DJ_CONTEXT_PATTERN =
  /\b(?:djing|dj(?:ing)?|spinning|playing\s+(?:a|at|for)|what\s+should\s+i\s+play|records?\s+(?:to\s+)?play|tunes?\s+for)\b/i;

const COLLECTION_COMMAND_SET_LIST_EVENT_PATTERN =
  /\b(?:house\s+party|block\s+party|wedding|gig\b|venue|crowd|basement(?:\s+bar)?|club\s+night|cocktail\s+hour|dinner\s+party|listening\s+session|afterparty|day\s+party|rooftop|\broof\b|weekend|festival|radio\s+show|friends?\s+tonight)\b/i;

const COLLECTION_COMMAND_SET_LIST_ENERGY_PATTERN =
  /\b(?:laid\s+back|warm[- ]?up|wind[- ]?down|peak\b|build\b|opener|closer|progression|opening\s+set|closing\s+set|energy|mood|vibes?|groov(?:y|e))\b/i;

const hasSetListEnergyArc = (prompt: string): boolean => {
  if (!COLLECTION_COMMAND_SET_LIST_ENERGY_PATTERN.test(prompt)) {
    return false;
  }

  const hasMellowSignal =
    /\b(?:laid\s+back|warm[- ]?up|wind[- ]?down|opener)\b/i.test(prompt);
  const hasPeakSignal = /\b(?:peak\b|build\b|closer)\b/i.test(prompt);

  if (hasMellowSignal && hasPeakSignal) {
    return true;
  }

  return COLLECTION_COMMAND_SET_LIST_ENERGY_PATTERN.test(prompt);
};

export const isCollectionCommandSetListPrompt = (prompt: string): boolean => {
  const trimmed = prompt.trim();
  if (!trimmed) {
    return false;
  }

  if (
    COLLECTION_COMMAND_SET_LIST_PROMPT_PATTERN.test(trimmed) ||
    COLLECTION_COMMAND_SET_LIST_EXPLICIT_PATTERN.test(trimmed)
  ) {
    return true;
  }

  const hasDjOrEventContext =
    COLLECTION_COMMAND_SET_LIST_DJ_CONTEXT_PATTERN.test(trimmed) ||
    COLLECTION_COMMAND_SET_LIST_EVENT_PATTERN.test(trimmed);

  if (hasDjOrEventContext && hasSetListEnergyArc(trimmed)) {
    return true;
  }

  return false;
};

export const promptMentionsSetList = (prompt: string): boolean =>
  isCollectionCommandSetListPrompt(prompt);
