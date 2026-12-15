import type { AdminPulseEventKind } from "src/types/dashboard.types";

export const ADMIN_PULSE_EVENT_LABELS: Record<AdminPulseEventKind, string> = {
  signup: "New account",
  opened_app: "Opened app",
  new_crate: "New crate",
  new_playlist: "New playlist",
  playback: "Playback",
};

export const formatAdminPulseRelativeTime = (
  iso: string,
  nowMs: number = Date.now(),
): string => {
  const occurredMs = Date.parse(iso);
  if (Number.isNaN(occurredMs)) {
    return iso;
  }

  const elapsedMinutes = Math.floor((nowMs - occurredMs) / 60_000);
  if (elapsedMinutes < 1) {
    return "just now";
  }
  if (elapsedMinutes < 60) {
    return `${elapsedMinutes}m ago`;
  }

  const elapsedHours = Math.floor(elapsedMinutes / 60);
  if (elapsedHours < 24) {
    return `${elapsedHours}h ago`;
  }

  const elapsedDays = Math.floor(elapsedHours / 24);
  return `${elapsedDays}d ago`;
};
