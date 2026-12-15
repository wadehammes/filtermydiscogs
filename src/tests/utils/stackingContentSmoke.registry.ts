export type StackingContentSmokeCase = {
  id: string;
  specPath: string;
  testTitle: string;
};

export const STACKING_CONTENT_SMOKE_CASES = [
  {
    id: "overlay-stack-escape",
    specPath: "src/components/OverlayStack/OverlayStack.spec.tsx",
    testTitle:
      "mounts an escaped portal on document.body when escapeStackingContext is set",
  },
  {
    id: "select-playback-dock",
    specPath: "src/components/Select/Select.spec.tsx",
    testTitle:
      "portals the listbox through OverlayStack above the playback dock",
  },
  {
    id: "autocomplete-playback-dock",
    specPath: "src/components/AutocompleteSelect/AutocompleteSelect.spec.tsx",
    testTitle:
      "portals the combobox popup through OverlayStack above the playback dock",
  },
  {
    id: "inline-popover-menu",
    specPath: "src/components/InlinePopoverMenu/InlinePopoverMenu.spec.tsx",
    testTitle:
      "opens a scrollable portaled menu panel with shared popup chrome",
  },
  {
    id: "filters-drawer-combobox",
    specPath: "src/components/FiltersDrawer/FiltersDrawer.spec.tsx",
    testTitle: "portals combobox popups into the bottom drawer overlay stack",
  },
  {
    id: "filters-bar-combobox",
    specPath: "src/components/StickyHeaderBar/StickyHeaderBar.spec.tsx",
    testTitle: "portals desktop filter combobox popups above the playback dock",
  },
  {
    id: "user-actions-menu",
    specPath: "src/components/StickyHeaderBar/UserActions.spec.tsx",
    testTitle: "portals the user menu to document.body",
  },
  {
    id: "crate-drawer-select",
    specPath: "src/components/CrateDrawer/CrateDrawer.spec.tsx",
    testTitle:
      "portals the crate selector listbox above the mobile bottom drawer",
  },
  {
    id: "release-modal-drawer",
    specPath: "src/components/ReleaseModal/ReleaseModal.spec.tsx",
    testTitle:
      "when the playback overlay portal is mounted, body-portals on document.body above the bottom drawer",
  },
  {
    id: "release-modal-youtube-override",
    specPath: "src/components/ReleaseModal/ReleaseModal.spec.tsx",
    testTitle:
      "stacks the YouTube override dialog visibly above an open release modal",
  },
  {
    id: "release-track-row-menu-stack",
    specPath: "src/components/ReleaseTrackRowMenu/ReleaseTrackRowMenu.spec.tsx",
    testTitle:
      "portals the menu panel to document.body when useMenuOverlayStack is enabled",
  },
  {
    id: "public-release-modal-dock",
    specPath: "src/components/PublicReleaseModal/PublicReleaseModal.spec.tsx",
    testTitle:
      "shell-portals with modalPublic width on the popup when a playback overlay portal is mounted",
  },
  {
    id: "workspace-overlay-scroll-modal",
    specPath:
      "src/components/WorkspaceOverlayScrollModal/WorkspaceOverlayScrollModal.spec.tsx",
    testTitle:
      "portals on document.body with playback-dock modal chrome above the dock",
  },
  {
    id: "sentry-feedback-drawer",
    specPath:
      "src/components/SentryUserFeedbackDialog/SentryUserFeedbackDialog.spec.tsx",
    testTitle:
      "when the playback overlay portal is mounted, renders on document.body above the bottom drawer",
  },
  {
    id: "release-card-crate-menu",
    specPath: "src/components/ReleaseCard/ReleaseCard.spec.tsx",
    testTitle: "portals the crate menu to document.body",
  },
  {
    id: "release-mini-player-crate-menu",
    specPath: "src/components/ReleaseMiniPlayer/ReleaseMiniPlayer.spec.tsx",
    testTitle: "portals the crate menu above the playback dock",
  },
  {
    id: "crate-detail-actions-menu",
    specPath: "src/components/Crates/CrateDetailActionsMenu.spec.tsx",
    testTitle: "portals the crate actions menu to document.body",
  },
  {
    id: "settings-default-view-select",
    specPath: "src/components/Settings/SettingsClient.spec.tsx",
    testTitle: "portals the default view select listbox to document.body",
  },
  {
    id: "release-summary-hero-crate-menu",
    specPath: "src/components/ReleaseSummaryHero/ReleaseSummaryHero.spec.tsx",
    testTitle: "portals the crate menu to document.body",
  },
  {
    id: "releases-table-crate-menu",
    specPath: "src/components/ReleasesTable/ReleasesTable.spec.tsx",
    testTitle: "portals the crate menu outside the clipped table cell",
  },
  {
    id: "release-notes-select",
    specPath: "src/components/ReleaseNotes/ReleaseNotesFormFields.spec.tsx",
    testTitle: "portals the note field select listbox to document.body",
  },
  {
    id: "release-similar-crate-menu",
    specPath:
      "src/components/ReleaseSimilarReleaseItem/ReleaseSimilarReleaseItem.spec.tsx",
    testTitle: "portals the crate menu to document.body",
  },
  {
    id: "release-list-item-crate-menu",
    specPath: "src/components/ReleaseListItem/ReleaseListItem.spec.tsx",
    testTitle: "portals the crate menu to document.body",
  },
  {
    id: "mobile-release-card-crate-menu",
    specPath: "src/components/ReleaseCard/MobileReleaseCard.spec.tsx",
    testTitle: "portals the crate menu to document.body",
  },
  {
    id: "filters-drawer-select",
    specPath: "src/components/FiltersDrawer/FiltersDrawer.spec.tsx",
    testTitle: "portals select popups into the bottom drawer overlay stack",
  },
  {
    id: "filters-drawer-views-menu",
    specPath: "src/components/FiltersDrawer/FiltersDrawer.spec.tsx",
    testTitle: "portals the Views menu into the bottom drawer overlay stack",
  },
  {
    id: "crate-section-accent-picker",
    specPath: "src/components/Crates/CrateSectionAccentPicker.spec.tsx",
    testTitle: "portals the section color menu to document.body",
  },
  {
    id: "crates-client-select",
    specPath: "src/components/Crates/CratesClient.spec.tsx",
    testTitle: "portals the crate selector listbox to document.body",
  },
  {
    id: "crate-drawer-desktop-sidebar",
    specPath: "src/components/CrateDrawer/CrateDrawer.spec.tsx",
    testTitle:
      "portals the crate selector listbox above the desktop releases sidebar shell",
  },
] as const satisfies readonly StackingContentSmokeCase[];
