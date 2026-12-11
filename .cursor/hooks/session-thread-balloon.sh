#!/usr/bin/env bash
set -euo pipefail

# preCompact + beforeSubmitPrompt: warn when context or message count is ballooning.
# Agent-turn nudges live in stop_section_thread_balloon (session-stop-checks.sh).

source "$(dirname "$0")/_lib.sh"

INPUT="$(cat)"
root="$(printf '%s' "$INPUT" | jq -r '.cwd // empty')"
[ -n "$root" ] && cd "$root"
STOP_ROOT="${root:-$(pwd)}"

event="$(printf '%s' "$INPUT" | jq -r '.hook_event_name // empty')"

case "$event" in
  preCompact)
    usage="$(printf '%s' "$INPUT" | jq -r '.context_usage_percent // 0')"
    messages="$(printf '%s' "$INPUT" | jq -r '.message_count // 0')"
    tokens="$(printf '%s' "$INPUT" | jq -r '.context_tokens // 0')"

    if [ "$usage" -ge 50 ] || [ "$messages" -ge 28 ]; then
      if ! thread_threshold_notified "precompact_user_warn"; then
        thread_mark_threshold "precompact_user_warn"
        msg="Context is about ${usage}% full (${messages} messages, ~${tokens} tokens). Cursor will summarize this thread soon. For filtermydiscogs, a **new** agent session in Herdr (repo root) is usually cheaper — paste only the current task and needed \`@\` paths."
        jq -n --arg m "$msg" '{ user_message: $m }'
        exit 0
      fi
    fi
    ;;
  beforeSubmitPrompt)
    prompt="$(printf '%s' "$INPUT" | jq -r '.prompt // empty' | tr -d '\n' | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')"
  # Skip nags on one-word replies.
    if [ "${#prompt}" -lt 8 ]; then
      exit 0
    fi

    user_msgs="$(thread_transcript_user_message_count "$INPUT")"
    if [ "$user_msgs" -ge 35 ] && ! thread_threshold_notified "thread_user_msgs_35"; then
      thread_mark_threshold "thread_user_msgs_35"
      msg="This thread has ~${user_msgs} user messages. Start a **new** agent session (Herdr pane at filtermydiscogs root) before the next big task — continuing burns context on old turns."
      jq -n --arg m "$msg" '{ continue: true, user_message: $m }'
      exit 0
    fi
    if [ "$user_msgs" -ge 22 ] && ! thread_threshold_notified "thread_user_msgs_22"; then
      thread_mark_threshold "thread_user_msgs_22"
      msg="This thread has ~${user_msgs} user messages. Narrow scope (\`@\` paths only) or start a fresh session when you switch stack layer or feature."
      jq -n --arg m "$msg" '{ continue: true, user_message: $m }'
      exit 0
    fi
    ;;
esac

exit 0