"use client";

let activePublicEngagementPlaylistId: string | null = null;

export const setPlaybackPublicEngagementPlaylistId = (
  playlistId: string | null,
) => {
  const trimmed = playlistId?.trim() ?? "";
  activePublicEngagementPlaylistId = trimmed.length > 0 ? trimmed : null;
};

export const readPlaybackPublicEngagementPlaylistId = (): string | null =>
  activePublicEngagementPlaylistId;
