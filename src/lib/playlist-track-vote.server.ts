import { and } from "@prisma/orm-postgres/orm-client";
import {
  PLAYLIST_TRACK_VOTE_DOWN,
  PLAYLIST_TRACK_VOTE_UP,
} from "src/constants/playlistTrackVote.constants";
import { db, orm, ormTimestamp } from "src/lib/db";
import { isPublicPlaylistOwnerViewer } from "src/lib/playlist-public-viewer.server";
import { findPublicPlaylistById } from "src/lib/public-playlist-query.server";
import type {
  PlaylistTrackRow,
  PlaylistTrackVoteDirection,
} from "src/types/playlist.types";
import {
  computePlaylistTrackVoteCountIncrements,
  resolvePlaylistTrackVoteToggle,
} from "src/utils/playlistTrackVote";

export type PlaylistTrackVoteCountsRow = {
  upCount: number;
  downCount: number;
};

export const mapPlaylistTrackVoteCounts = (row: {
  upCount: number;
  downCount: number;
}): PlaylistTrackVoteCountsRow => ({
  upCount: row.upCount,
  downCount: row.downCount,
});

export const attachViewerVotesToPlaylistTracks = async (
  ownerUserId: number,
  playlistId: string,
  tracks: PlaylistTrackRow[],
  voterKeys: string[] | null,
): Promise<PlaylistTrackRow[]> => {
  if (!voterKeys?.length || tracks.length === 0) {
    return tracks;
  }

  const votes = await listViewerVotesForPlaylist(
    ownerUserId,
    playlistId,
    voterKeys,
    tracks.map((track) => track.track_key),
  );

  return tracks.map((track) => ({
    ...track,
    viewerVote: votes.get(track.track_key) ?? null,
  }));
};

const listViewerVotesForPlaylist = async (
  ownerUserId: number,
  playlistId: string,
  voterKeys: string[],
  trackKeys: string[],
): Promise<Map<string, PlaylistTrackVoteDirection>> => {
  if (trackKeys.length === 0) {
    return new Map();
  }

  const rows = await orm.PlaylistTrackVotes.where({
    userId: ownerUserId,
    playlistId,
  })
    .where((vote) =>
      and(vote.voterKey.in(voterKeys), vote.trackKey.in(trackKeys)),
    )
    .select("trackKey", "vote", "voterKey")
    .all();

  const votes = new Map<string, PlaylistTrackVoteDirection>();

  for (const row of rows) {
    const vote = row.vote as PlaylistTrackVoteDirection;
    const existing = votes.get(row.trackKey);

    if (!existing || row.voterKey.startsWith("user:")) {
      votes.set(row.trackKey, vote);
    }
  }

  return votes;
};

export const mergeAnonymousPlaylistVoterVotes = async (
  ownerUserId: number,
  playlistId: string,
  viewerUserId: number,
  anonymousVoterId: string,
): Promise<void> => {
  const trimmedAnon = anonymousVoterId.trim();

  if (!trimmedAnon) {
    return;
  }

  const anonKey = `anon:${trimmedAnon}`;
  const userKey = `user:${viewerUserId}`;

  await db.transaction(async (tx) => {
    const txOrm = tx.orm.public;

    const anonVotes = await txOrm.PlaylistTrackVotes.where({
      userId: ownerUserId,
      playlistId,
      voterKey: anonKey,
    })
      .select("trackKey", "vote")
      .all();

    if (anonVotes.length === 0) {
      return;
    }

    const userVotes = await txOrm.PlaylistTrackVotes.where({
      userId: ownerUserId,
      playlistId,
      voterKey: userKey,
    })
      .where((vote) =>
        vote.trackKey.in(anonVotes.map((anonVote) => anonVote.trackKey)),
      )
      .select("trackKey")
      .all();
    const userVoteTracks = new Set(userVotes.map((vote) => vote.trackKey));

    await anonVotes.reduce(async (previous, anonVote) => {
      await previous;

      if (!userVoteTracks.has(anonVote.trackKey)) {
        await txOrm.PlaylistTrackVotes.where({
          userId: ownerUserId,
          playlistId,
          trackKey: anonVote.trackKey,
          voterKey: anonKey,
        }).update({
          voterKey: userKey,
        });
        return;
      }

      await txOrm.PlaylistTrackVotes.where({
        userId: ownerUserId,
        playlistId,
        trackKey: anonVote.trackKey,
        voterKey: anonKey,
      }).deleteAndCount();

      const trackRow = await txOrm.PlaylistTracks.where({
        userId: ownerUserId,
        playlistId,
        trackKey: anonVote.trackKey,
      })
        .select("upCount", "downCount")
        .first();

      if (!trackRow) {
        return;
      }

      const nextUpCount =
        anonVote.vote === PLAYLIST_TRACK_VOTE_UP
          ? Math.max(0, trackRow.upCount - 1)
          : trackRow.upCount;
      const nextDownCount =
        anonVote.vote === PLAYLIST_TRACK_VOTE_DOWN
          ? Math.max(0, trackRow.downCount - 1)
          : trackRow.downCount;

      if (
        nextUpCount !== trackRow.upCount ||
        nextDownCount !== trackRow.downCount
      ) {
        await txOrm.PlaylistTracks.where({
          userId: ownerUserId,
          playlistId,
          trackKey: anonVote.trackKey,
        }).update({
          upCount: nextUpCount,
          downCount: nextDownCount,
        });
      }
    }, Promise.resolve());
  });
};

export type RecordPublicPlaylistTrackVoteInput = {
  playlistId: string;
  trackKey: string;
  requestedVote: PlaylistTrackVoteDirection;
  voterKey: string;
  viewerUserId?: number | null;
  anonymousVoterId?: string | null;
};

export type RecordPublicPlaylistTrackVoteResult = {
  track_key: string;
  upCount: number;
  downCount: number;
  viewerVote: PlaylistTrackVoteDirection | null;
} | null;

export const recordPublicPlaylistTrackVote = async (
  input: RecordPublicPlaylistTrackVoteInput,
): Promise<RecordPublicPlaylistTrackVoteResult> => {
  const playlist = await findPublicPlaylistById(input.playlistId);

  if (!playlist) {
    return null;
  }

  const trackRow = await orm.PlaylistTracks.where({
    userId: playlist.user_id,
    playlistId: playlist.id,
    trackKey: input.trackKey,
  })
    .select("upCount", "downCount")
    .first();

  if (!trackRow) {
    return null;
  }

  if (isPublicPlaylistOwnerViewer(playlist.user_id, input.viewerUserId)) {
    return {
      track_key: input.trackKey,
      ...mapPlaylistTrackVoteCounts(trackRow),
      viewerVote: null,
    };
  }

  if (input.viewerUserId != null && input.anonymousVoterId?.trim()) {
    await mergeAnonymousPlaylistVoterVotes(
      playlist.user_id,
      playlist.id,
      input.viewerUserId,
      input.anonymousVoterId,
    );
  }

  const updated = await db.transaction(async (tx) => {
    const txOrm = tx.orm.public;

    const trackRowInTx = await txOrm.PlaylistTracks.where({
      userId: playlist.user_id,
      playlistId: playlist.id,
      trackKey: input.trackKey,
    })
      .select("upCount", "downCount")
      .first();

    if (!trackRowInTx) {
      return null;
    }

    const existing = await txOrm.PlaylistTrackVotes.where({
      userId: playlist.user_id,
      playlistId: playlist.id,
      trackKey: input.trackKey,
      voterKey: input.voterKey,
    })
      .select("vote")
      .first();

    const previousVote = (existing?.vote ??
      null) as PlaylistTrackVoteDirection | null;
    const nextVote = resolvePlaylistTrackVoteToggle(
      input.requestedVote,
      previousVote,
    );

    const countsBefore = mapPlaylistTrackVoteCounts(trackRowInTx);
    const { upIncrement, downIncrement } =
      computePlaylistTrackVoteCountIncrements(
        { ...countsBefore, viewerVote: previousVote },
        input.requestedVote,
      );

    if (nextVote === null && existing) {
      await txOrm.PlaylistTrackVotes.where({
        userId: playlist.user_id,
        playlistId: playlist.id,
        trackKey: input.trackKey,
        voterKey: input.voterKey,
      }).deleteAndCount();
    } else if (nextVote !== null) {
      const voteNow = ormTimestamp(new Date());
      await txOrm.PlaylistTrackVotes.upsert({
        create: {
          userId: playlist.user_id,
          playlistId: playlist.id,
          trackKey: input.trackKey,
          voterKey: input.voterKey,
          vote: nextVote,
          updatedAt: voteNow,
        },
        update: { vote: nextVote, updatedAt: voteNow },
        conflictOn: {
          userId: playlist.user_id,
          playlistId: playlist.id,
          trackKey: input.trackKey,
          voterKey: input.voterKey,
        },
      });
    }

    let updatedCounts = trackRowInTx;

    if (upIncrement !== 0 || downIncrement !== 0) {
      const nextUpCount = trackRowInTx.upCount + upIncrement;
      const nextDownCount = trackRowInTx.downCount + downIncrement;

      await txOrm.PlaylistTracks.where({
        userId: playlist.user_id,
        playlistId: playlist.id,
        trackKey: input.trackKey,
      }).update({
        upCount: nextUpCount,
        downCount: nextDownCount,
      });

      updatedCounts = {
        upCount: nextUpCount,
        downCount: nextDownCount,
      };
    }

    return {
      counts: updatedCounts,
      viewerVote: nextVote,
    };
  });

  if (!updated) {
    return null;
  }

  return {
    track_key: input.trackKey,
    ...mapPlaylistTrackVoteCounts(updated.counts),
    viewerVote: updated.viewerVote,
  };
};
