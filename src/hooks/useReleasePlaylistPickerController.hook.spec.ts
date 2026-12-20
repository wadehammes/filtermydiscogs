import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { QueryClient } from "@tanstack/react-query";
import { act, waitFor } from "@testing-library/react";
import { api } from "src/api/urls";
import { SUPPORT_PROJECT_TOAST_CONTEXT_SESSION_KEY } from "src/constants/supportProjectToast.constants";
import { AuthQueryKeys } from "src/hooks/queries/querykeys.constants";
import { useReleasePlaylistPickerController } from "src/hooks/useReleasePlaylistPickerController.hook";
import type { AuthStatus } from "src/services/auth.service";
import { addPlaylistTrackBodyFactory } from "src/tests/factories/AddPlaylistTrackBody.factory";
import { playlistSummaryFactory } from "src/tests/factories/PlaylistSummary.factory";
import { trackMetadataBodyFactory } from "src/tests/factories/TrackMetadataBody.factory";
import { mockApiResponse } from "src/tests/mocks/mockApiResponse";
import { testAuthenticatedAuthState } from "src/tests/utils/testAuthStates";
import { renderFeatureHook } from "test-utils";

jest.mock("src/api/urls");

const mockApi = jest.mocked(api);
const playlistsApiError = new Error("Playlists API request failed");

describe("useReleasePlaylistPickerController", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    if (!jest.isMockFunction(mockApi.playlists)) {
      Object.assign(mockApi, { playlists: jest.fn() });
    }
    mockApiResponse(true, mockApi.playlists, [], playlistsApiError);
  });

  it("when mounted with authenticated user, loads playlists with metadata track_key for membership", async () => {
    const metadata = trackMetadataBodyFactory.opening();

    renderFeatureHook(
      () =>
        useReleasePlaylistPickerController({
          metadata,
          trackTitle: "Opening",
        }),
      { authInitialState: testAuthenticatedAuthState },
    );

    await waitFor(() => {
      expect(mockApi.playlists).toHaveBeenCalledWith({
        trackKey: metadata.track_key,
      });
    });
  });

  it("when opening the create playlist dialog, calls onRequestCloseMenu", () => {
    const onRequestCloseMenu = jest.fn();
    const metadata = trackMetadataBodyFactory.opening();

    const { result } = renderFeatureHook(() =>
      useReleasePlaylistPickerController({
        metadata,
        trackTitle: "Opening",
        onRequestCloseMenu,
      }),
    );

    act(() => {
      result.current.submenuPanelProps?.onOpenCreateDialog();
    });

    expect(onRequestCloseMenu).toHaveBeenCalledTimes(1);
    expect(result.current.createDialogProps.isOpen).toBe(true);
  });

  it("when picking a playlist that already contains the track, removes the track", async () => {
    if (!jest.isMockFunction(mockApi.addTrackToPlaylist)) {
      Object.assign(mockApi, { addTrackToPlaylist: jest.fn() });
    }
    if (!jest.isMockFunction(mockApi.removeTrackFromPlaylist)) {
      Object.assign(mockApi, { removeTrackFromPlaylist: jest.fn() });
    }
    mockApiResponse(
      true,
      mockApi.removeTrackFromPlaylist,
      undefined,
      new Error("Remove track from playlist failed"),
    );

    const metadata = trackMetadataBodyFactory.opening();

    const { result } = renderFeatureHook(
      () =>
        useReleasePlaylistPickerController({
          metadata,
          trackTitle: "Opening",
        }),
      { authInitialState: testAuthenticatedAuthState },
    );

    await act(async () => {
      await result.current.submenuPanelProps.onPickPlaylist(
        "pl-in",
        "Testing",
        true,
      );
    });

    expect(mockApi.removeTrackFromPlaylist).toHaveBeenCalledWith(
      "pl-in",
      metadata.track_key,
    );
    expect(mockApi.addTrackToPlaylist).not.toHaveBeenCalled();
  });

  it("when picking a playlist, adds the track body including release_snapshot for public share art", async () => {
    if (!jest.isMockFunction(mockApi.addTrackToPlaylist)) {
      Object.assign(mockApi, { addTrackToPlaylist: jest.fn() });
    }
    mockApiResponse(
      true,
      mockApi.addTrackToPlaylist,
      { sort_order: 1 },
      new Error("Add track to playlist failed"),
    );

    const metadata = addPlaylistTrackBodyFactory.opening();

    const { result } = renderFeatureHook(
      () =>
        useReleasePlaylistPickerController({
          metadata,
          trackTitle: "Opening",
        }),
      { authInitialState: testAuthenticatedAuthState },
    );

    await act(async () => {
      await result.current.submenuPanelProps.onPickPlaylist(
        "pl-new",
        "Sunday",
        false,
      );
    });

    expect(mockApi.addTrackToPlaylist).toHaveBeenCalledWith("pl-new", metadata);
    expect(metadata.release_snapshot?.basic_information.cover_image).toContain(
      "i.discogs.com",
    );
  });

  it("when creating a playlist from the dialog, posts name and publicDescription then adds the track", async () => {
    if (!jest.isMockFunction(mockApi.createPlaylist)) {
      Object.assign(mockApi, { createPlaylist: jest.fn() });
    }
    if (!jest.isMockFunction(mockApi.addTrackToPlaylist)) {
      Object.assign(mockApi, { addTrackToPlaylist: jest.fn() });
    }

    const created = playlistSummaryFactory.build({ name: "New list" });
    mockApiResponse(
      true,
      mockApi.createPlaylist,
      { playlist: created },
      new Error("Create playlist failed"),
    );
    mockApiResponse(
      true,
      mockApi.addTrackToPlaylist,
      { sort_order: 0 },
      new Error("Add track to playlist failed"),
    );

    const metadata = addPlaylistTrackBodyFactory.opening();

    const { result } = renderFeatureHook(
      () =>
        useReleasePlaylistPickerController({
          metadata,
          trackTitle: "Opening",
        }),
      { authInitialState: testAuthenticatedAuthState },
    );

    await act(async () => {
      await result.current.createDialogProps.onCreate({
        name: "  New list  ",
        publicDescription: "For the floor",
      });
    });

    expect(mockApi.createPlaylist).toHaveBeenCalledWith({
      name: "New list",
      publicDescription: "For the floor",
    });
    expect(mockApi.addTrackToPlaylist).toHaveBeenCalledWith(
      created.id,
      metadata,
    );
    expect(metadata.release_snapshot?.basic_information.thumb).toContain(
      "i.discogs.com",
    );
    expect(result.current.createDialogProps.isOpen).toBe(false);
  });

  it("when create playlist returns support toast fields, updates auth cache and session", async () => {
    if (!jest.isMockFunction(mockApi.createPlaylist)) {
      Object.assign(mockApi, { createPlaylist: jest.fn() });
    }
    if (!jest.isMockFunction(mockApi.addTrackToPlaylist)) {
      Object.assign(mockApi, { addTrackToPlaylist: jest.fn() });
    }

    const created = playlistSummaryFactory.build({ name: "New list" });
    mockApiResponse(
      true,
      mockApi.createPlaylist,
      {
        playlist: created,
        showSupportProjectToast: true,
        supportProjectToastContext: "firstPlaylist",
      },
      new Error("Create playlist failed"),
    );
    mockApiResponse(
      true,
      mockApi.addTrackToPlaylist,
      { sort_order: 0 },
      new Error("Add track to playlist failed"),
    );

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

    const metadata = addPlaylistTrackBodyFactory.opening();

    const { result } = renderFeatureHook(
      () =>
        useReleasePlaylistPickerController({
          metadata,
          trackTitle: "Opening",
        }),
      {
        authInitialState: testAuthenticatedAuthState,
        queryClient,
      },
    );

    await act(async () => {
      await result.current.createDialogProps.onCreate({
        name: "New list",
        publicDescription: "For the floor",
      });
    });

    expect(
      sessionStorage.getItem(SUPPORT_PROJECT_TOAST_CONTEXT_SESSION_KEY),
    ).toBe("firstPlaylist");
    expect(queryClient.getQueryData<AuthStatus>(AuthQueryKeys.all())).toEqual({
      ...authStatus,
      showSupportProjectToast: true,
    });
  });
});
