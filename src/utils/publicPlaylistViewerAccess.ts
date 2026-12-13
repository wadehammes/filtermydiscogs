import type { PublicPlaylistResponse } from "src/types/playlist.types";

export type PublicPlaylistViewerAuthState = {
  isCheckingAuth: boolean;
  isAuthenticated: boolean;
  username: string | null;
};

const normalizeShareUsername = (username: string | null | undefined) =>
  username?.trim().toLowerCase() ?? "";

export const resolvePublicPlaylistViewerIsOwner = (
  response: PublicPlaylistResponse,
  auth: PublicPlaylistViewerAuthState,
): boolean => {
  if (response.viewerIsOwner === true) {
    return true;
  }

  if (response.viewerIsOwner === false) {
    return false;
  }

  const playlistUsername = normalizeShareUsername(response.playlist.username);
  const viewerUsername = normalizeShareUsername(auth.username);

  if (
    auth.isAuthenticated &&
    auth.username &&
    playlistUsername &&
    viewerUsername
  ) {
    return playlistUsername === viewerUsername;
  }

  if (auth.isCheckingAuth) {
    return false;
  }

  if (auth.isAuthenticated && auth.username) {
    return true;
  }

  return false;
};
