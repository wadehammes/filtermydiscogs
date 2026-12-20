"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAtomValue, useSetAtom } from "jotai";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "src/api/urls";
import { collectionCommandPaletteOpenAtom } from "src/atoms/collectionCommandPaletteUi.atoms";
import {
  FiltersActionTypes,
  sessionFiltersAtom,
} from "src/atoms/filters.atoms";
import { DEFAULT_COLLECTION_COMMAND_SHORTCUT } from "src/constants/collectionCommand.constants";
import { useAuth } from "src/context/auth.context";
import { useOptionalCrateActions } from "src/context/crate.context";
import {
  CrateQueryKeys,
  CratesQueryKeys,
} from "src/hooks/queries/querykeys.constants";
import { useUserPreferencesQuery } from "src/hooks/queries/useUserPreferencesQuery";
import {
  useAllReleases,
  useFacetOptions,
  useFiltersDispatch,
} from "src/hooks/useFilterAtoms.hook";
import { useFilterViews } from "src/hooks/useFilterViews.hook";
import type { CollectionCommandIntent } from "src/lib/validation/collectionCommand.schemas";
import type { CollectionCommandSetListRecommendation } from "src/lib/validation/collectionCommandSetList.schemas";
import type { DiscogsRelease } from "src/types";
import type { PersistedFiltersJson } from "src/types/filters.types";
import { addCollectionCommandReleasesToCrate } from "src/utils/collectionCommandCrateFromPreview";
import type { CollectionCommandCrateFromPreviewProgress } from "src/utils/collectionCommandCrateFromPreviewProgress";
import { buildCollectionCommandExamplePrompts } from "src/utils/collectionCommandExamplePrompts";
import { sanitizeCollectionCommandIntent } from "src/utils/collectionCommandIntent";
import {
  buildCollectionCommandFilterInterpretRequest,
  buildCollectionCommandInterpretRequest,
} from "src/utils/collectionCommandInterpretRequest";
import { registerCollectionCommandPaletteOpen } from "src/utils/collectionCommandPaletteBridge";
import {
  promptMentionsCollectionCrate,
  shouldClearCollectionCommandPreview,
} from "src/utils/collectionCommandPalettePreview";
import {
  formatCollectionCommandPreviewDetails,
  listCollectionCommandMatchedReleases,
  previewCollectionCommandFilters,
} from "src/utils/collectionCommandPreview";
import {
  clearCollectionCommandPromptHistory,
  readCollectionCommandPromptHistory,
  recordCollectionCommandPromptHistory,
} from "src/utils/collectionCommandPromptHistory";
import { resolveCollectionCommandSetListCatalogSource } from "src/utils/collectionCommandSetListCatalogSource";
import {
  buildCollectionCommandSetListPreviewRows,
  resolveCollectionCommandSetListReleases,
} from "src/utils/collectionCommandSetListReleases";
import {
  buildCollectionCommandCrateName,
  buildCollectionCommandViewName,
} from "src/utils/collectionCommandViewName";
import { computeFacetOptions } from "src/utils/computeFacetOptions";
import {
  inactiveFilterSelectionDefaults,
  persistedFiltersEqual,
} from "src/utils/filtersStorage";
import {
  eventMatchesShortcut,
  isTypingTarget,
} from "src/utils/keyboardShortcut";
import { resolveCollectionCommandSetListCrateName } from "src/utils/resolveCollectionCommandSetListCrateName";
import { shouldIncludeSetListCatalogInInterpretRequest } from "src/utils/shouldIncludeSetListCatalogInInterpretRequest";
import { applySupportProjectToastFromApi } from "src/utils/supportProjectToastFromApi";
import { toast } from "src/utils/toast";

export const useCollectionCommandPalette = () => {
  const { state: authState } = useAuth();
  const queryClient = useQueryClient();
  const allReleases = useAllReleases();
  const facetOptions = useFacetOptions();
  const commandPaletteFacetOptionsFromCollection = useMemo(() => {
    if (allReleases.length === 0) {
      return null;
    }

    return computeFacetOptions({
      releases: allReleases,
      ...inactiveFilterSelectionDefaults,
    });
  }, [allReleases]);
  const commandPaletteFacetOptions =
    commandPaletteFacetOptionsFromCollection ?? facetOptions;
  const commandPaletteFacetOptionsRef = useRef(commandPaletteFacetOptions);
  commandPaletteFacetOptionsRef.current = commandPaletteFacetOptions;
  const allReleasesRef = useRef(allReleases);
  allReleasesRef.current = allReleases;
  const facetOptionsRef = useRef(facetOptions);
  facetOptionsRef.current = facetOptions;
  const sessionFilters = useAtomValue(sessionFiltersAtom);
  const filtersDispatch = useFiltersDispatch();
  const { saveViewFromFilters, canAddView } = useFilterViews();
  const crateActions = useOptionalCrateActions();

  const { data: preferences } = useUserPreferencesQuery({
    userId: authState.userId,
    enabled: authState.isAuthenticated && !authState.isCheckingAuth,
  });

  const shortcut =
    preferences?.collectionCommandPaletteShortcut ??
    DEFAULT_COLLECTION_COMMAND_SHORTCUT;
  const paletteEnabled = preferences?.collectionCommandPaletteEnabled ?? true;

  const [open, setOpen] = useState(false);
  const setCollectionCommandPaletteOpen = useSetAtom(
    collectionCommandPaletteOpenAtom,
  );

  useEffect(() => {
    setCollectionCommandPaletteOpen(open);

    return () => {
      setCollectionCommandPaletteOpen(false);
    };
  }, [open, setCollectionCommandPaletteOpen]);
  const [query, setQuery] = useState("");
  const [previewFilters, setPreviewFilters] =
    useState<PersistedFiltersJson | null>(null);
  const [previewIntent, setPreviewIntent] =
    useState<CollectionCommandIntent | null>(null);
  const [previewSourcePrompt, setPreviewSourcePrompt] = useState<string | null>(
    null,
  );
  const [previewSetList, setPreviewSetList] =
    useState<CollectionCommandSetListRecommendation | null>(null);
  const [setListCatalogReleases, setSetListCatalogReleases] = useState<
    readonly DiscogsRelease[]
  >([]);
  const setListCatalogReleasesRef = useRef<readonly DiscogsRelease[]>([]);
  const [crateFromPreviewProgress, setCrateFromPreviewProgress] =
    useState<CollectionCommandCrateFromPreviewProgress | null>(null);
  const isCreatingCrateFromPreview = crateFromPreviewProgress !== null;
  const [promptHistoryRevision, setPromptHistoryRevision] = useState(0);
  const [exampleShuffleSeed, setExampleShuffleSeed] = useState(0);
  const promptHistory = useMemo(() => {
    if (!open) {
      return [];
    }

    return readCollectionCommandPromptHistory(authState.userId).filter(
      () => promptHistoryRevision >= 0,
    );
  }, [authState.userId, open, promptHistoryRevision]);
  const examplePrompts = useMemo(
    () =>
      buildCollectionCommandExamplePrompts({
        filters: sessionFilters,
        facetOptions,
        releases: allReleases,
        shuffleSeed: exampleShuffleSeed,
      }),
    [allReleases, exampleShuffleSeed, facetOptions, sessionFilters],
  );

  const interpretMutation = useMutation({
    mutationFn: async (prompt: string) => {
      if (!shouldIncludeSetListCatalogInInterpretRequest(prompt)) {
        setListCatalogReleasesRef.current = [];
        return api.interpretCollectionCommand(
          buildCollectionCommandFilterInterpretRequest({
            prompt,
            commandPaletteFacetOptions: commandPaletteFacetOptionsRef.current,
            facetOptions: facetOptionsRef.current,
          }),
        );
      }

      const { releases, commandPaletteFacetOptions } =
        await resolveCollectionCommandSetListCatalogSource({
          username: authState.username,
          inMemoryReleases: allReleasesRef.current,
          winnowedFacetOptions: facetOptionsRef.current,
        });

      setListCatalogReleasesRef.current = releases;

      return api.interpretCollectionCommand(
        buildCollectionCommandInterpretRequest({
          prompt,
          allReleases: releases,
          commandPaletteFacetOptions,
          facetOptions: facetOptionsRef.current,
        }),
      );
    },
    onSuccess: (response, prompt) => {
      applySupportProjectToastFromApi(queryClient, response);
      if (response.mode === "setList") {
        setPreviewSetList(response.setList);
        setSetListCatalogReleases(setListCatalogReleasesRef.current);
        setPreviewFilters(null);
        setPreviewIntent(null);
        setPreviewSourcePrompt(prompt);
        return;
      }

      const sanitized = sanitizeCollectionCommandIntent(
        response.intent,
        commandPaletteFacetOptionsRef.current,
      );
      setPreviewSetList(null);
      setSetListCatalogReleases([]);
      setPreviewIntent(response.intent);
      setPreviewFilters(sanitized.filters);
      setPreviewSourcePrompt(prompt);
    },
    onError: () => {
      setPreviewSetList(null);
      setSetListCatalogReleases([]);
      setPreviewFilters(null);
      setPreviewIntent(null);
      setPreviewSourcePrompt(null);
      toast.error("Couldn't run that command.");
    },
  });

  const preview = useMemo(() => {
    if (!previewFilters) {
      return null;
    }

    const { matchCount } = previewCollectionCommandFilters({
      releases: allReleases,
      filters: previewFilters,
    });

    return {
      matchCount,
      facts: formatCollectionCommandPreviewDetails(previewFilters),
    };
  }, [allReleases, previewFilters]);

  const setListReleaseSource =
    setListCatalogReleases.length > 0 ? setListCatalogReleases : allReleases;

  const previewSetListDisplay = useMemo(() => {
    if (!previewSetList) {
      return null;
    }

    return {
      setTitle: previewSetList.setTitle,
      arcSummary: previewSetList.arcSummary,
      pickCount: previewSetList.picks.length,
      rows: buildCollectionCommandSetListPreviewRows({
        setList: previewSetList,
        releases: setListReleaseSource,
      }),
      confidenceNotes: previewSetList.confidenceNotes,
    };
  }, [previewSetList, setListReleaseSource]);

  const clearPreview = useCallback(() => {
    setPreviewFilters(null);
    setPreviewIntent(null);
    setPreviewSetList(null);
    setSetListCatalogReleases([]);
    setPreviewSourcePrompt(null);
    setCrateFromPreviewProgress(null);
    interpretMutation.reset();
  }, [interpretMutation]);

  const resetPaletteState = useCallback(() => {
    setQuery("");
    clearPreview();
  }, [clearPreview]);

  const recordPromptIfNeeded = useCallback(() => {
    const prompt = query.trim();
    if (!prompt) {
      return;
    }

    recordCollectionCommandPromptHistory({
      userId: authState.userId,
      prompt,
    });
  }, [authState.userId, query]);

  const clearPromptHistory = useCallback(() => {
    clearCollectionCommandPromptHistory(authState.userId);
    setPromptHistoryRevision((revision) => revision + 1);
  }, [authState.userId]);

  const closePalette = useCallback(() => {
    setOpen(false);
    resetPaletteState();
  }, [resetPaletteState]);

  const openPalette = useCallback(() => {
    if (!paletteEnabled) {
      return;
    }

    setExampleShuffleSeed((seed) => seed + 1);
    setOpen(true);
  }, [paletteEnabled]);

  const applyPreviewFilters = useCallback(() => {
    if (!previewFilters) {
      return;
    }

    filtersDispatch({
      type: FiltersActionTypes.ApplySessionFilters,
      payload: previewFilters,
    });

    recordPromptIfNeeded();

    toast.success("Filters applied");
    closePalette();
  }, [closePalette, filtersDispatch, previewFilters, recordPromptIfNeeded]);

  const runInterpret = useCallback(() => {
    const prompt = query.trim();
    if (!prompt || interpretMutation.isPending) {
      return;
    }

    interpretMutation.mutate(prompt);
  }, [interpretMutation, query]);

  const runInterpretForPrompt = useCallback(
    (prompt: string) => {
      const trimmed = prompt.trim();
      if (!trimmed || interpretMutation.isPending) {
        return;
      }

      setQuery(trimmed);
      interpretMutation.mutate(trimmed);
    },
    [interpretMutation],
  );

  const saveFilterViewFromPreview = useCallback(() => {
    if (!previewFilters) {
      return;
    }

    const suggestedViewName = previewIntent?.suggestedViewName?.trim();
    const viewName = buildCollectionCommandViewName({
      prompt: query,
      ...(suggestedViewName ? { suggestedViewName } : {}),
      filters: previewFilters,
      ...(previewIntent ? { intent: previewIntent } : {}),
    });

    const saved = saveViewFromFilters(viewName, previewFilters);

    if (!saved) {
      return;
    }

    recordPromptIfNeeded();

    closePalette();
  }, [
    closePalette,
    previewFilters,
    previewIntent,
    query,
    recordPromptIfNeeded,
    saveViewFromFilters,
  ]);

  const canSaveFromPreview = Boolean(previewFilters) && canAddView;

  const canCreateCrateFromPreview =
    Boolean(previewFilters) && (preview?.matchCount ?? 0) > 0;

  const preferCreateCrateAction =
    canCreateCrateFromPreview && promptMentionsCollectionCrate(query);

  const setListMatchedReleases = useMemo(() => {
    if (!previewSetList) {
      return [];
    }

    return resolveCollectionCommandSetListReleases({
      setList: previewSetList,
      releases: setListReleaseSource,
    });
  }, [previewSetList, setListReleaseSource]);

  const setListPickCount = previewSetList?.picks.length ?? 0;
  const canCreateSetCrateFromPreview =
    setListPickCount > 0 && setListMatchedReleases.length === setListPickCount;

  const preferSetListPreviewAction =
    canCreateSetCrateFromPreview && !isCreatingCrateFromPreview;

  const runCollectionCommandCrateFromPreview = useCallback(
    async ({
      crateName,
      releases,
    }: {
      crateName: string;
      releases: readonly DiscogsRelease[];
    }): Promise<{ addedCount: number; crateId: string } | null> => {
      const createCrate = crateActions?.createCrate;
      if (!createCrate) {
        toast.error("Crates aren't available right now.");
        return null;
      }

      if (releases.length === 0) {
        toast.error("No matching releases to add.");
        return null;
      }

      setCrateFromPreviewProgress({ phase: "creating" });

      try {
        const crateId = await createCrate(crateName);
        if (!crateId) {
          toast.error("Couldn't create the crate.");
          return null;
        }

        setCrateFromPreviewProgress({
          phase: "adding",
          processed: 0,
          total: releases.length,
        });

        const addedCount = await addCollectionCommandReleasesToCrate({
          crateId,
          releases,
          addReleaseToCrate: api.addReleaseToCrate,
          onReleaseProcessed: (processed, total) => {
            setCrateFromPreviewProgress({ phase: "adding", processed, total });
          },
        });

        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: CrateQueryKeys.byUserAndId(authState.userId, crateId),
          }),
          queryClient.invalidateQueries({
            queryKey: CratesQueryKeys.byUserId(authState.userId),
          }),
        ]);

        return { addedCount, crateId };
      } catch {
        toast.error("Couldn't create a crate from that.");
        return null;
      } finally {
        setCrateFromPreviewProgress(null);
      }
    },
    [authState.userId, crateActions, queryClient],
  );

  const createSetCrateFromPreview = useCallback(async () => {
    if (!previewSetList || isCreatingCrateFromPreview) {
      return;
    }

    const catalogReleases =
      setListCatalogReleases.length > 0
        ? setListCatalogReleases
        : (
            await resolveCollectionCommandSetListCatalogSource({
              username: authState.username,
              inMemoryReleases: allReleases,
              winnowedFacetOptions: facetOptions,
            })
          ).releases;

    const matchedReleases = resolveCollectionCommandSetListReleases({
      setList: previewSetList,
      releases: catalogReleases,
    });

    const pickCount = previewSetList.picks.length;
    if (matchedReleases.length === 0) {
      toast.error(
        "None of the set picks are in your collection. Try syncing, then run the command again.",
      );
      return;
    }

    if (matchedReleases.length < pickCount) {
      toast.error(
        `Only ${matchedReleases.length} of ${pickCount} set picks are in your collection. Sync or load more releases, then try again.`,
      );
      return;
    }

    const crateName = resolveCollectionCommandSetListCrateName(previewSetList);

    const result = await runCollectionCommandCrateFromPreview({
      crateName,
      releases: matchedReleases,
    });

    if (!result) {
      return;
    }

    const { addedCount } = result;

    recordPromptIfNeeded();

    crateActions?.openDrawer();

    toast.success(
      addedCount === matchedReleases.length
        ? `Crate “${crateName}” created with ${addedCount} releases`
        : `Crate “${crateName}” created with ${addedCount} of ${matchedReleases.length} releases`,
    );
    closePalette();
  }, [
    allReleases,
    authState.username,
    closePalette,
    crateActions,
    facetOptions,
    isCreatingCrateFromPreview,
    previewSetList,
    recordPromptIfNeeded,
    runCollectionCommandCrateFromPreview,
    setListCatalogReleases,
  ]);

  const createCrateFromPreview = useCallback(async () => {
    if (!previewFilters || isCreatingCrateFromPreview) {
      return;
    }

    const matchedReleases = listCollectionCommandMatchedReleases({
      releases: allReleases,
      filters: previewFilters,
    });

    const suggestedViewName = previewIntent?.suggestedViewName?.trim();
    const crateName = buildCollectionCommandCrateName({
      prompt: query,
      ...(suggestedViewName ? { suggestedViewName } : {}),
      filters: previewFilters,
      ...(previewIntent ? { intent: previewIntent } : {}),
    });

    const result = await runCollectionCommandCrateFromPreview({
      crateName,
      releases: matchedReleases,
    });

    if (!result) {
      return;
    }

    const { addedCount } = result;

    recordPromptIfNeeded();

    crateActions?.openDrawer();

    toast.success(
      addedCount === matchedReleases.length
        ? `Crate “${crateName}” created with ${addedCount} releases`
        : `Crate “${crateName}” created with ${addedCount} of ${matchedReleases.length} releases`,
    );
    closePalette();
  }, [
    allReleases,
    closePalette,
    crateActions,
    isCreatingCrateFromPreview,
    previewFilters,
    previewIntent,
    query,
    recordPromptIfNeeded,
    runCollectionCommandCrateFromPreview,
  ]);

  useEffect(() => {
    if (
      !shouldClearCollectionCommandPreview({
        query,
        previewSourcePrompt,
        hasPreview: Boolean(previewFilters) || Boolean(previewSetList),
      })
    ) {
      return;
    }

    clearPreview();
  }, [
    clearPreview,
    previewFilters,
    previewSetList,
    previewSourcePrompt,
    query,
  ]);

  useEffect(() => {
    if (!previewIntent || previewSetList) {
      return;
    }

    const sanitized = sanitizeCollectionCommandIntent(
      previewIntent,
      commandPaletteFacetOptions,
    );

    setPreviewFilters((previous) => {
      if (previous && persistedFiltersEqual(previous, sanitized.filters)) {
        return previous;
      }

      return sanitized.filters;
    });
  }, [commandPaletteFacetOptions, previewIntent, previewSetList]);

  useEffect(
    () => registerCollectionCommandPaletteOpen(openPalette),
    [openPalette],
  );

  useEffect(() => {
    if (!paletteEnabled) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (isTypingTarget(event.target)) {
        return;
      }

      if (!eventMatchesShortcut(event, shortcut)) {
        return;
      }

      event.preventDefault();
      setOpen((previous) => {
        if (previous) {
          resetPaletteState();
          return false;
        }

        setExampleShuffleSeed((seed) => seed + 1);
        return true;
      });
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [paletteEnabled, resetPaletteState, shortcut]);

  const startOver = resetPaletteState;

  return {
    open,
    query,
    setQuery,
    startOver,
    openPalette,
    closePalette,
    shortcut,
    paletteEnabled,
    promptHistory,
    clearPromptHistory,
    examplePrompts,
    interpretMutation,
    preview,
    previewSourcePrompt,
    previewSetList,
    previewSetListDisplay,
    previewIntent,
    previewFilters,
    runInterpret,
    runInterpretForPrompt,
    applyPreviewFilters,
    saveFilterViewFromPreview,
    canSaveFromPreview,
    createCrateFromPreview,
    canCreateCrateFromPreview,
    preferCreateCrateAction,
    createSetCrateFromPreview,
    canCreateSetCrateFromPreview,
    preferSetListPreviewAction,
    isCreatingCrateFromPreview,
    crateFromPreviewProgress,
  };
};
