"use client";

import classNames from "classnames";
import { Command } from "cmdk";
import { useAtomValue, useSetAtom } from "jotai";
import {
  type KeyboardEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { collectionCommandSetListPickReportRequestAtom } from "src/atoms/collectionCommandSetListPickReportUi.atoms";
import { CollectionCommandBetaChip } from "src/components/CollectionCommandPalette/CollectionCommandBetaChip.component";
import { CollectionCommandPreviewBlock } from "src/components/CollectionCommandPalette/CollectionCommandPreviewBlock.component";
import { CollectionCommandSetListPreviewBlock } from "src/components/CollectionCommandPalette/CollectionCommandSetListPreviewBlock.component";
import { CollectionCommandSetListPickReportPanelHost } from "src/components/CollectionCommandSetListPickReportDialog/CollectionCommandSetListPickReportDialog.component";
import {
  COLLECTION_COMMAND_CLEAR_RECENT_LABEL,
  COLLECTION_COMMAND_CREATE_CRATE_PROGRESS_CREATING,
  COLLECTION_COMMAND_INPUT_PLACEHOLDER,
  COLLECTION_COMMAND_PROMPT_MAX_LENGTH,
  COLLECTION_COMMAND_REPORT_ISSUE_LABEL,
  COLLECTION_COMMAND_START_OVER_LABEL,
} from "src/constants/collectionCommand.constants";
import { COLLECTION_COMMAND_CREATE_SET_CRATE_LABEL } from "src/constants/collectionCommandSetList.constants";
import { useCollectionCommandPalette } from "src/hooks/useCollectionCommandPalette.hook";
import { openCollectionCommandSentryFeedback } from "src/lib/sentry/openCollectionCommandSentryFeedback.client";
import { ClockThinIcon } from "src/styles/icons/ClockThinIcon.component";
import { QuestionThinIcon } from "src/styles/icons/QuestionThinIcon.component";
import { ReturnThinIcon } from "src/styles/icons/ReturnThinIcon.component";
import { SparklesThinIcon } from "src/styles/icons/SparklesThinIcon.component";
import accessibilityStyles from "src/styles/modules/accessibility.module.css";
import dialogBackdropStyles from "src/ui/AppDialog/dialog-backdrop.module.css";
import { Button } from "src/ui/Button/Button.component";
import inlineMenuStyles from "src/ui/InlinePopoverMenu/InlinePopoverMenu.module.css";
import { buildCollectionCommandFeedbackContext } from "src/utils/buildCollectionCommandFeedbackContext";
import { resolveCollectionCommandCrateFromPreviewLoadingText } from "src/utils/collectionCommandCrateFromPreviewProgress";
import { openCollectionCommandSetListPickReportDialog } from "src/utils/collectionCommandSetListPickReportDialogBridge";
import type { CollectionCommandSetListPreviewRow } from "src/utils/collectionCommandSetListReleases";
import { definedProps } from "src/utils/definedProps";
import { resolveCollectionCommandReportPrompt } from "src/utils/resolveCollectionCommandReportPrompt";
import styles from "./CollectionCommandPalette.module.css";

export const CollectionCommandPalette = () => {
  const pickReportRequest = useAtomValue(
    collectionCommandSetListPickReportRequestAtom,
  );
  const setPickReportRequest = useSetAtom(
    collectionCommandSetListPickReportRequestAtom,
  );

  const {
    open,
    query,
    setQuery,
    closePalette,
    promptHistory,
    clearPromptHistory,
    interpretMutation,
    preview,
    previewIntent,
    runInterpret,
    runInterpretForPrompt,
    applyPreviewFilters,
    saveFilterViewFromPreview,
    canSaveFromPreview,
    createCrateFromPreview,
    canCreateCrateFromPreview,
    isCreatingCrateFromPreview,
    crateFromPreviewProgress,
    preferCreateCrateAction,
    previewSourcePrompt,
    previewSetList,
    previewSetListDisplay,
    createSetCrateFromPreview,
    canCreateSetCrateFromPreview,
    preferSetListPreviewAction,
    examplePrompts,
    startOver,
  } = useCollectionCommandPalette();

  useEffect(() => {
    if (!open) {
      setPickReportRequest(null);
    }
  }, [open, setPickReportRequest]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape") {
        return;
      }

      if (event.defaultPrevented || pickReportRequest !== null) {
        return;
      }

      if (document.querySelectorAll('[role="dialog"]').length > 1) {
        return;
      }

      event.preventDefault();
      closePalette();
    };

    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [closePalette, open, pickReportRequest]);

  return open ? (
    <div className={styles.dialog}>
      <Button
        type="button"
        variant="ghost"
        className={classNames(
          dialogBackdropStyles.scrim,
          dialogBackdropStyles.panelDismiss,
        )}
        aria-label="Dismiss collection command"
        onPress={() => {
          if (pickReportRequest !== null) {
            return;
          }

          closePalette();
        }}
      >
        <span className={accessibilityStyles.visuallyHidden}>
          Dismiss collection command
        </span>
      </Button>
      <CollectionCommandPanel
        className={classNames(styles.panel, {
          [styles.panelSetList]: previewSetListDisplay,
        })}
        query={query}
        setQuery={setQuery}
        promptHistory={promptHistory}
        clearPromptHistory={clearPromptHistory}
        interpretMutation={interpretMutation}
        preview={preview}
        previewIntent={previewIntent}
        runInterpret={runInterpret}
        runInterpretForPrompt={runInterpretForPrompt}
        applyPreviewFilters={applyPreviewFilters}
        saveFilterViewFromPreview={saveFilterViewFromPreview}
        canSaveFromPreview={canSaveFromPreview}
        createCrateFromPreview={createCrateFromPreview}
        canCreateCrateFromPreview={canCreateCrateFromPreview}
        isCreatingCrateFromPreview={isCreatingCrateFromPreview}
        crateFromPreviewProgress={crateFromPreviewProgress}
        preferCreateCrateAction={preferCreateCrateAction}
        previewSourcePrompt={previewSourcePrompt}
        previewSetList={previewSetList}
        previewSetListDisplay={previewSetListDisplay}
        createSetCrateFromPreview={createSetCrateFromPreview}
        canCreateSetCrateFromPreview={canCreateSetCrateFromPreview}
        preferSetListPreviewAction={preferSetListPreviewAction}
        examplePrompts={examplePrompts}
        closePalette={closePalette}
        startOver={startOver}
      />
    </div>
  ) : null;
};

type CollectionCommandPanelProps = {
  className?: string;
  query: string;
  setQuery: (value: string) => void;
  promptHistory: ReturnType<
    typeof useCollectionCommandPalette
  >["promptHistory"];
  clearPromptHistory: ReturnType<
    typeof useCollectionCommandPalette
  >["clearPromptHistory"];
  interpretMutation: ReturnType<
    typeof useCollectionCommandPalette
  >["interpretMutation"];
  preview: ReturnType<typeof useCollectionCommandPalette>["preview"];
  previewIntent: ReturnType<
    typeof useCollectionCommandPalette
  >["previewIntent"];
  runInterpret: () => void;
  runInterpretForPrompt: (prompt: string) => void;
  applyPreviewFilters: () => void;
  saveFilterViewFromPreview: () => void;
  canSaveFromPreview: boolean;
  createCrateFromPreview: () => void;
  canCreateCrateFromPreview: boolean;
  isCreatingCrateFromPreview: boolean;
  crateFromPreviewProgress: ReturnType<
    typeof useCollectionCommandPalette
  >["crateFromPreviewProgress"];
  preferCreateCrateAction: boolean;
  previewSourcePrompt: ReturnType<
    typeof useCollectionCommandPalette
  >["previewSourcePrompt"];
  previewSetList: ReturnType<
    typeof useCollectionCommandPalette
  >["previewSetList"];
  previewSetListDisplay: ReturnType<
    typeof useCollectionCommandPalette
  >["previewSetListDisplay"];
  createSetCrateFromPreview: () => void;
  canCreateSetCrateFromPreview: boolean;
  preferSetListPreviewAction: boolean;
  examplePrompts: string[];
  closePalette: () => void;
  startOver: () => void;
};

const CollectionCommandPanel = ({
  className,
  query,
  setQuery,
  promptHistory,
  clearPromptHistory,
  interpretMutation,
  preview,
  previewIntent,
  runInterpret,
  runInterpretForPrompt,
  applyPreviewFilters,
  saveFilterViewFromPreview,
  canSaveFromPreview,
  createCrateFromPreview,
  canCreateCrateFromPreview,
  isCreatingCrateFromPreview,
  crateFromPreviewProgress,
  preferCreateCrateAction,
  previewSourcePrompt,
  previewSetList,
  previewSetListDisplay,
  createSetCrateFromPreview,
  canCreateSetCrateFromPreview,
  preferSetListPreviewAction,
  examplePrompts,
  closePalette,
  startOver,
}: CollectionCommandPanelProps) => {
  const commandInputRef = useRef<HTMLInputElement>(null);

  const releaseCommandInputFocus = useCallback(() => {
    const input = commandInputRef.current;
    if (!input) {
      return;
    }

    input.blur();
    requestAnimationFrame(() => {
      input.blur();
    });
  }, []);
  const primaryPreviewActionRef = useRef<HTMLButtonElement>(null);
  const pendingPrimaryPreviewFocusRef = useRef(false);
  const [highlightedValue, setHighlightedValue] = useState("");
  const queryIsEmpty = query.trim().length === 0;
  const hasSetListPreview = previewSetListDisplay !== null;
  const hasCommandPreview = preview !== null || hasSetListPreview;
  const canStartOver =
    !queryIsEmpty || hasCommandPreview || interpretMutation.isError;
  const canClearRecent =
    promptHistory.length > 0 && queryIsEmpty && !hasCommandPreview;

  const crateFromPreviewLoadingText =
    crateFromPreviewProgress !== null
      ? resolveCollectionCommandCrateFromPreviewLoadingText(
          crateFromPreviewProgress,
        )
      : null;

  const handleStartOver = useCallback(() => {
    startOver();
    setHighlightedValue("");
    commandInputRef.current?.focus();
  }, [startOver]);

  let interpretErrorMessage: string | undefined;
  if (interpretMutation.isError && interpretMutation.error) {
    interpretErrorMessage =
      interpretMutation.error instanceof Error
        ? interpretMutation.error.message
        : "Interpret failed";
  }

  const openCommandFeedback = useCallback(() => {
    closePalette();
    openCollectionCommandSentryFeedback(
      buildCollectionCommandFeedbackContext({
        prompt: resolveCollectionCommandReportPrompt({
          query,
          previewSourcePrompt,
        }),
        ...definedProps({
          interpretError: interpretErrorMessage,
        }),
        preview,
        previewSetList,
        previewIntent,
      }),
    );
  }, [
    closePalette,
    interpretErrorMessage,
    preview,
    previewIntent,
    previewSetList,
    previewSourcePrompt,
    query,
  ]);

  const handleReportCommandIssue = useCallback(() => {
    openCommandFeedback();
  }, [openCommandFeedback]);

  const handleReportSetListPick = useCallback(
    (row: CollectionCommandSetListPreviewRow) => {
      if (!previewSetList) {
        return;
      }

      openCollectionCommandSetListPickReportDialog({
        prompt: resolveCollectionCommandReportPrompt({
          query,
          previewSourcePrompt,
        }),
        previewSetList,
        row,
      });
    },
    [previewSetList, previewSourcePrompt, query],
  );

  let primaryPreviewCommandValue = "apply-filters";
  if (preferSetListPreviewAction) {
    primaryPreviewCommandValue = "create-set-crate";
  } else if (preferCreateCrateAction) {
    primaryPreviewCommandValue = "create-crate";
  }

  const focusPrimaryPreviewAction = useCallback(() => {
    commandInputRef.current?.blur();

    const focusTarget = (): boolean => {
      const element =
        primaryPreviewActionRef.current ??
        commandInputRef.current
          ?.closest("[cmdk-root]")
          ?.querySelector<HTMLElement>(
            `[cmdk-item][data-value='${primaryPreviewCommandValue}']`,
          ) ??
        null;

      if (!(element instanceof HTMLElement)) {
        return false;
      }

      element.focus();
      return document.activeElement === element;
    };

    if (focusTarget()) {
      pendingPrimaryPreviewFocusRef.current = false;
      return;
    }

    pendingPrimaryPreviewFocusRef.current = true;

    let attempts = 0;
    const retry = () => {
      attempts += 1;
      if (focusTarget() || attempts >= 8) {
        pendingPrimaryPreviewFocusRef.current = false;
        return;
      }

      requestAnimationFrame(retry);
    };

    requestAnimationFrame(retry);
  }, [primaryPreviewCommandValue]);

  const setPrimaryPreviewActionRef = useCallback(
    (node: HTMLButtonElement | null) => {
      primaryPreviewActionRef.current = node;

      if (!(node && pendingPrimaryPreviewFocusRef.current)) {
        return;
      }

      pendingPrimaryPreviewFocusRef.current = false;
      commandInputRef.current?.blur();
      node.focus();
    },
    [],
  );

  useEffect(() => {
    if (hasCommandPreview) {
      return undefined;
    }

    const frame = requestAnimationFrame(() => {
      commandInputRef.current?.focus();
    });

    return () => cancelAnimationFrame(frame);
  }, [hasCommandPreview]);

  useLayoutEffect(() => {
    if (!hasCommandPreview) {
      pendingPrimaryPreviewFocusRef.current = false;
      return undefined;
    }

    setHighlightedValue(primaryPreviewCommandValue);
    pendingPrimaryPreviewFocusRef.current = true;
    focusPrimaryPreviewAction();

    if (hasSetListPreview) {
      document
        .querySelector<HTMLElement>('[data-testid="fmdCollectionCommandList"]')
        ?.scrollTo({ top: 0 });
    }

    return undefined;
  }, [
    focusPrimaryPreviewAction,
    hasCommandPreview,
    hasSetListPreview,
    primaryPreviewCommandValue,
  ]);

  useEffect(() => {
    if (hasCommandPreview) {
      return undefined;
    }

    if (query.trim().length > 0) {
      setHighlightedValue("run-interpret");
      return undefined;
    }

    setHighlightedValue("");
    return undefined;
  }, [hasCommandPreview, query]);

  const handleApplyPreviewFilters = useCallback(() => {
    releaseCommandInputFocus();
    applyPreviewFilters();
  }, [applyPreviewFilters, releaseCommandInputFocus]);

  const handleCreateCrateFromPreview = useCallback(() => {
    releaseCommandInputFocus();
    void createCrateFromPreview();
  }, [createCrateFromPreview, releaseCommandInputFocus]);

  const handleCreateSetCrateFromPreview = useCallback(() => {
    releaseCommandInputFocus();
    void createSetCrateFromPreview();
  }, [createSetCrateFromPreview, releaseCommandInputFocus]);

  const handleSaveFilterViewFromPreview = useCallback(() => {
    releaseCommandInputFocus();
    saveFilterViewFromPreview();
  }, [releaseCommandInputFocus, saveFilterViewFromPreview]);

  const handleCommandInputKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key !== "Enter") {
        return;
      }

      if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) {
        return;
      }

      event.preventDefault();

      if (interpretMutation.isPending || isCreatingCrateFromPreview) {
        return;
      }

      if (hasCommandPreview) {
        if (highlightedValue === "save-filter-view") {
          handleSaveFilterViewFromPreview();
        } else if (highlightedValue === "create-set-crate") {
          handleCreateSetCrateFromPreview();
        } else if (highlightedValue === "create-crate") {
          handleCreateCrateFromPreview();
        } else if (highlightedValue === "apply-filters") {
          handleApplyPreviewFilters();
        } else if (preferSetListPreviewAction) {
          handleCreateSetCrateFromPreview();
        } else if (preferCreateCrateAction) {
          handleCreateCrateFromPreview();
        } else {
          handleApplyPreviewFilters();
        }

        return;
      }

      if (query.trim().length > 0) {
        runInterpret();
      }
    },
    [
      handleApplyPreviewFilters,
      handleCreateCrateFromPreview,
      handleCreateSetCrateFromPreview,
      handleSaveFilterViewFromPreview,
      highlightedValue,
      interpretMutation.isPending,
      isCreatingCrateFromPreview,
      hasCommandPreview,
      preferCreateCrateAction,
      preferSetListPreviewAction,
      query,
      runInterpret,
    ],
  );

  const handleCommandKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      if (event.key !== "Enter") {
        return;
      }

      if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) {
        return;
      }

      if (event.target === commandInputRef.current) {
        return;
      }

      const item = (event.target as HTMLElement).closest<HTMLElement>(
        "[cmdk-item]",
      );

      if (!item || item.getAttribute("aria-disabled") === "true") {
        return;
      }

      event.preventDefault();
      item.dispatchEvent(new Event("cmdk-item-select", { bubbles: false }));
    },
    [],
  );

  const applyFiltersAction = ({ primary }: { primary: boolean }) => (
    <Command.Item
      asChild
      value="apply-filters"
      onSelect={handleApplyPreviewFilters}
      disabled={isCreatingCrateFromPreview}
    >
      <Button
        ref={primary ? setPrimaryPreviewActionRef : undefined}
        variant={primary ? "primary" : "ghost"}
        size={primary ? "sm" : "md"}
        className={classNames(
          classNames({
            [styles.commandActionPrimaryCta]: primary,
            [styles.commandActionSecondary]: !primary,
          }),
        )}
        data-testid={primary ? "fmdCollectionCommandApplyFilters" : undefined}
        disabled={isCreatingCrateFromPreview}
        onPress={handleApplyPreviewFilters}
      >
        <span className={styles.actionLabel}>Apply filters</span>
        {primary ? (
          <span className={styles.actionShortcut} aria-hidden>
            <ReturnThinIcon height={16} width={16} />
          </span>
        ) : null}
      </Button>
    </Command.Item>
  );

  const createCrateAction = ({ primary }: { primary: boolean }) =>
    canCreateCrateFromPreview ? (
      <Command.Item
        asChild
        value="create-crate"
        onSelect={handleCreateCrateFromPreview}
        disabled={isCreatingCrateFromPreview}
      >
        <Button
          ref={primary ? setPrimaryPreviewActionRef : undefined}
          variant={primary ? "primary" : "ghost"}
          size={primary ? "sm" : "md"}
          className={classNames(
            classNames({
              [styles.commandActionPrimaryCta]: primary,
              [styles.commandActionSecondary]: !primary,
            }),
          )}
          disabled={isCreatingCrateFromPreview}
          isLoading={isCreatingCrateFromPreview}
          loadingText={
            crateFromPreviewLoadingText ??
            COLLECTION_COMMAND_CREATE_CRATE_PROGRESS_CREATING
          }
          onPress={() => {
            void handleCreateCrateFromPreview();
          }}
        >
          {isCreatingCrateFromPreview ? null : (
            <>
              <span className={styles.actionLabel}>Create crate</span>
              {primary ? (
                <span className={styles.actionShortcut} aria-hidden>
                  <ReturnThinIcon height={16} width={16} />
                </span>
              ) : null}
            </>
          )}
        </Button>
      </Command.Item>
    ) : null;

  const createSetCrateAction = ({ primary }: { primary: boolean }) =>
    canCreateSetCrateFromPreview ? (
      <Command.Item
        asChild
        value="create-set-crate"
        onSelect={handleCreateSetCrateFromPreview}
        disabled={isCreatingCrateFromPreview}
      >
        <Button
          ref={primary ? setPrimaryPreviewActionRef : undefined}
          variant={primary ? "primary" : "ghost"}
          size={primary ? "sm" : "md"}
          className={classNames(
            classNames({
              [styles.commandActionPrimaryCta]: primary,
              [styles.commandActionSecondary]: !primary,
            }),
          )}
          disabled={isCreatingCrateFromPreview}
          isLoading={isCreatingCrateFromPreview}
          loadingText={
            crateFromPreviewLoadingText ??
            COLLECTION_COMMAND_CREATE_CRATE_PROGRESS_CREATING
          }
          onPress={() => {
            void handleCreateSetCrateFromPreview();
          }}
        >
          {isCreatingCrateFromPreview ? null : (
            <>
              <span className={styles.actionLabel}>
                {COLLECTION_COMMAND_CREATE_SET_CRATE_LABEL}
              </span>
              {primary ? (
                <span className={styles.actionShortcut} aria-hidden>
                  <ReturnThinIcon height={16} width={16} />
                </span>
              ) : null}
            </>
          )}
        </Button>
      </Command.Item>
    ) : null;

  const cratePreviewProgressStatus =
    crateFromPreviewProgress?.phase === "adding" ? (
      <p
        className={styles.previewCrateProgress}
        role="status"
        aria-live="polite"
        data-testid="fmdCollectionCommandCrateProgress"
      >
        {crateFromPreviewLoadingText}
      </p>
    ) : null;

  return (
    <div
      className={className}
      role="dialog"
      aria-label="Collection command"
      aria-busy={isCreatingCrateFromPreview}
      data-testid="fmdCollectionCommandPalette"
    >
      <Command
        onMouseDown={(event) => event.stopPropagation()}
        className={styles.command}
        label="Collection command"
        shouldFilter={false}
        value={highlightedValue}
        onValueChange={setHighlightedValue}
        onKeyDown={handleCommandKeyDown}
      >
        <div className={styles.commandInputRow}>
          <SparklesThinIcon
            className={styles.commandInputIcon}
            width={16}
            height={16}
          />

          <Command.Input
            ref={commandInputRef}
            autoFocus
            readOnly={isCreatingCrateFromPreview}
            className={styles.commandInput}
            data-testid="fmdCollectionCommandInput"
            placeholder={COLLECTION_COMMAND_INPUT_PLACEHOLDER}
            maxLength={COLLECTION_COMMAND_PROMPT_MAX_LENGTH}
            value={query}
            onValueChange={setQuery}
            onKeyDown={handleCommandInputKeyDown}
            disabled={interpretMutation.isPending || isCreatingCrateFromPreview}
          />

          <CollectionCommandBetaChip />
        </div>
        <Command.List
          className={classNames(styles.commandList, {
            [styles.commandListWithPreview]: hasCommandPreview,
          })}
          data-testid="fmdCollectionCommandList"
        >
          {queryIsEmpty && promptHistory.length === 0 ? (
            <section
              className={styles.recentSection}
              aria-label="Example commands"
              data-testid="fmdCollectionCommandExamples"
            >
              <ul className={styles.recentList}>
                {examplePrompts.map((prompt) => (
                  <li key={prompt}>
                    <Button
                      type="button"
                      variant="ghost"
                      className={classNames(
                        inlineMenuStyles.itemNeutral,
                        styles.recentRow,
                      )}
                      onPress={() => {
                        runInterpretForPrompt(prompt);
                        setHighlightedValue("");
                      }}
                    >
                      <SparklesThinIcon
                        className={styles.itemIcon}
                        width={16}
                        height={16}
                      />

                      <span className={styles.itemTitle}>{prompt}</span>
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {queryIsEmpty && promptHistory.length > 0 ? (
            <section
              className={styles.recentSection}
              aria-label="Past commands"
            >
              <ul className={styles.recentList}>
                {promptHistory.map((entry) => (
                  <li key={`${entry.usedAt}-${entry.prompt}`}>
                    <Button
                      type="button"
                      variant="ghost"
                      className={classNames(
                        inlineMenuStyles.itemNeutral,
                        styles.recentRow,
                      )}
                      onPress={() => {
                        setQuery(entry.prompt);
                        setHighlightedValue("");
                        commandInputRef.current?.focus();
                      }}
                    >
                      <ClockThinIcon
                        className={styles.itemIcon}
                        width={16}
                        height={16}
                      />

                      <span className={styles.itemTitle}>{entry.prompt}</span>
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {query.trim().length > 0 && !hasCommandPreview ? (
            <div className={styles.actionStack}>
              <Command.Item
                asChild
                value="run-interpret"
                onSelect={runInterpret}
                disabled={interpretMutation.isPending}
              >
                <Button
                  variant="ghost"
                  size="md"
                  className={classNames(
                    styles.commandActionPrimary,
                    styles.commandActionRun,
                  )}
                  disabled={interpretMutation.isPending}
                  isLoading={interpretMutation.isPending}
                  loadingText="Running…"
                  onPress={runInterpret}
                >
                  {interpretMutation.isPending ? null : (
                    <>
                      <span className={styles.actionLabel}>Run</span>
                      <span className={styles.actionShortcut} aria-hidden>
                        <ReturnThinIcon height={16} width={16} />
                      </span>
                    </>
                  )}
                </Button>
              </Command.Item>
            </div>
          ) : null}

          {hasSetListPreview && previewSetListDisplay ? (
            <CollectionCommandSetListPreviewBlock
              pickCount={previewSetListDisplay.pickCount}
              setTitle={previewSetListDisplay.setTitle}
              arcSummary={previewSetListDisplay.arcSummary}
              rows={previewSetListDisplay.rows}
              confidenceNotes={previewSetListDisplay.confidenceNotes}
              onReportPick={handleReportSetListPick}
            />
          ) : null}

          {preview ? (
            <CollectionCommandPreviewBlock
              matchCount={preview.matchCount}
              facts={preview.facts}
              confidenceNotes={previewIntent?.confidenceNotes}
            />
          ) : null}
        </Command.List>

        {hasSetListPreview || preview ? (
          <div
            className={styles.commandPreviewDock}
            data-testid="fmdCollectionCommandPreviewDock"
          >
            {hasSetListPreview ? (
              <div
                className={classNames(
                  styles.previewActionStack,
                  styles.previewActionStackDocked,
                )}
              >
                {cratePreviewProgressStatus}
                {createSetCrateAction({ primary: true })}
              </div>
            ) : null}
            {preview ? (
              <div
                className={classNames(
                  styles.previewActionStack,
                  styles.previewActionStackDocked,
                )}
              >
                {cratePreviewProgressStatus}
                {preferCreateCrateAction ? (
                  <>
                    {createCrateAction({ primary: true })}
                    {applyFiltersAction({ primary: false })}
                  </>
                ) : (
                  <>
                    {applyFiltersAction({ primary: true })}
                    {canSaveFromPreview ? (
                      <Command.Item
                        asChild
                        value="save-filter-view"
                        onSelect={handleSaveFilterViewFromPreview}
                      >
                        <Button
                          variant="ghost"
                          size="md"
                          className={styles.commandActionSecondary}
                          onPress={handleSaveFilterViewFromPreview}
                        >
                          <span className={styles.actionLabel}>Save view</span>
                        </Button>
                      </Command.Item>
                    ) : null}
                    {createCrateAction({ primary: false })}
                  </>
                )}
                {preferCreateCrateAction && canSaveFromPreview ? (
                  <Command.Item
                    asChild
                    value="save-filter-view"
                    onSelect={handleSaveFilterViewFromPreview}
                  >
                    <Button
                      variant="ghost"
                      size="md"
                      className={styles.commandActionSecondary}
                      onPress={handleSaveFilterViewFromPreview}
                    >
                      <span className={styles.actionLabel}>Save view</span>
                    </Button>
                  </Command.Item>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}
        <footer
          className={styles.panelFooter}
          data-testid="fmdCollectionCommandPanelFooter"
        >
          <div className={styles.panelFooterStart}>
            {canStartOver ? (
              <button
                type="button"
                className={styles.panelFooterAction}
                data-testid="fmdCollectionCommandStartOver"
                onClick={handleStartOver}
              >
                {COLLECTION_COMMAND_START_OVER_LABEL}
              </button>
            ) : null}
            {canClearRecent ? (
              <button
                type="button"
                className={styles.panelFooterAction}
                onClick={clearPromptHistory}
              >
                {COLLECTION_COMMAND_CLEAR_RECENT_LABEL}
              </button>
            ) : null}
          </div>
          <button
            type="button"
            className={styles.panelFooterAction}
            data-testid="fmdCollectionCommandReportIssue"
            onClick={handleReportCommandIssue}
          >
            <QuestionThinIcon
              className={styles.panelFooterIcon}
              width={12}
              height={12}
            />

            <span>{COLLECTION_COMMAND_REPORT_ISSUE_LABEL}</span>
          </button>
        </footer>
      </Command>
      <CollectionCommandSetListPickReportPanelHost />
    </div>
  );
};
