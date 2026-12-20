import { beforeEach, describe, expect, it } from "@jest/globals";
import { QueryClient } from "@tanstack/react-query";
import { PlaylistShareControlsPageObject } from "src/components/PlaylistShareControls/PlaylistShareControls.po";
import { SUPPORT_PROJECT_TOAST_CONTEXT_SESSION_KEY } from "src/constants/supportProjectToast.constants";
import { AuthQueryKeys } from "src/hooks/queries/querykeys.constants";
import type { AuthStatus } from "src/services/auth.service";
import { playlistDetailFactory } from "src/tests/factories/PlaylistDetail.factory";
import { fireEvent, screen, waitFor } from "test-utils";

let po: PlaylistShareControlsPageObject;

describe("PlaylistShareControls", () => {
  beforeEach(() => {
    po = new PlaylistShareControlsPageObject();
  });

  it("when playlist detail is still loading, disables the public link switch", () => {
    po.mockActivePlaylistPending();
    po.renderPlaylistShareControls();
    expect(screen.getByRole("switch", { name: /Public link/i })).toBeDisabled();
  });

  it("when the active playlist is private, shows only-you copy and keeps copy hidden", () => {
    po.mockActivePlaylist();
    po.renderPlaylistShareControls();

    expect(
      screen.getByText("Only you can view this playlist."),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Copy link" }),
    ).not.toBeInTheDocument();
  });

  it("when enabling the public link returns support toast fields, updates auth cache and session", async () => {
    const privatePlaylist = po.mockActivePlaylist();
    const publicPlaylist = playlistDetailFactory.build({
      id: privatePlaylist.id,
      private: false,
    });
    po.mockUpdatePlaylistResponse(publicPlaylist, {
      showSupportProjectToast: true,
      supportProjectToastContext: "firstPublicShare",
    });

    const queryClient = new QueryClient();
    const authStatus: AuthStatus = {
      isAuthenticated: true,
      username: "digger",
      userId: "42",
      avatarUrl: null,
      reconnectUsername: null,
      rateLimited: false,
      discogsUnavailable: false,
      showSupportProjectToast: false,
    };
    queryClient.setQueryData(AuthQueryKeys.all(), authStatus);

    po.renderPlaylistShareControls({ queryClient });

    const publicLinkSwitch = screen.getByRole("switch", {
      name: /Public link/i,
    });
    await waitFor(() => {
      expect(publicLinkSwitch).not.toBeDisabled();
    });

    fireEvent.click(publicLinkSwitch);

    await waitFor(() => {
      expect(po.mockApi.updatePlaylist).toHaveBeenCalledWith(
        privatePlaylist.id,
        { private: false },
      );
    });

    expect(
      sessionStorage.getItem(SUPPORT_PROJECT_TOAST_CONTEXT_SESSION_KEY),
    ).toBe("firstPublicShare");
    expect(queryClient.getQueryData<AuthStatus>(AuthQueryKeys.all())).toEqual({
      ...authStatus,
      showSupportProjectToast: true,
    });
  });
});
