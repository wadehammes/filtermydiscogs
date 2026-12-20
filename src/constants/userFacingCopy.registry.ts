import {
  ABOUT_DONATION_BODY,
  ABOUT_GITHUB_TILE_BODY,
  ABOUT_GITHUB_TILE_TITLE,
  ABOUT_LEGAL_TILE_BODY,
  ABOUT_PAGE_BODY,
  ABOUT_WHY_HEADING,
  ABOUT_WHY_PARAGRAPHS,
  ABOUT_WHY_SIGNOFF,
} from "src/constants/about.constants";
import {
  COLLECTION_COMMAND_FEEDBACK_SENTRY_DELIVERY_FAILED_MESSAGE,
  COLLECTION_COMMAND_SET_LIST_PICK_REPORT_TRAINING_NOTE,
  DEFAULT_COLLECTION_COMMAND_SHORTCUT_DISPLAY,
} from "src/constants/collectionCommand.constants";
import {
  CONTACT_FORM_PAGE_LEDE,
  CONTACT_FORM_PAGE_TITLE,
  CONTACT_FORM_SUCCESS_TOAST_MESSAGE,
  CONTACT_NAV_LABEL,
  CONTACT_PAGE_BUG_REPORT_TILE_BODY,
  CONTACT_PAGE_EMAIL_TILE_BODY,
} from "src/constants/contactForm.constants";
import {
  CONTACT_FORM_RECEIVED_EMAIL_SUBJECT,
  contactFormReceivedEmailCopy,
} from "src/constants/contactFormEmailCopy.constants";
import { CONTACT_PAGE_LINK_TILES } from "src/constants/contactPageLinks.constants";
import {
  COOKIE_CONSENT_DESCRIPTION,
  COOKIE_CONSENT_TITLE,
} from "src/constants/cookieConsentCopy.constants";
import {
  DASHBOARD_PLAYBACK_SECTION_LEDE,
  DUPLICATES_EMPTY_TITLE,
} from "src/constants/dashboardCopy.constants";
import { DONATION_PRODUCT } from "src/constants/donate.constants";
import {
  EMAIL_ACCOUNT_CAPTURE_TOAST_ACTION_LABEL,
  EMAIL_ACCOUNT_CAPTURE_TOAST_DESCRIPTION,
  EMAIL_ACCOUNT_CAPTURE_TOAST_TITLE,
} from "src/constants/emailAccountToast.constants";
import {
  FAQ_PAGE_LEDE,
  FAQ_PAGE_TITLE,
  SITE_FAQ_ENTRIES,
} from "src/constants/faq.constants";
import {
  getLoginPageCopyEntries,
  LOGIN_PAGE_COPY_SOURCE_FILES,
  type LoginPageCopyEntry,
} from "src/constants/loginPageCopy.registry";
import {
  MARKETING_COLLECTION_INSIGHTS_BULLET,
  MARKETING_CRATE_ORGANIZE_BULLET,
  MARKETING_CRATE_ORGANIZE_BULLET_GENERIC,
  MARKETING_FILTER_BULLET,
  MARKETING_MOSAIC_BULLET,
  MARKETING_PLAYLIST_BULLET,
  MARKETING_PLAYLIST_BULLET_PUBLIC_PAGE,
} from "src/constants/marketingPublicCopy";
import {
  formatPlaylistSkippedNotInCollectionToast,
  PLAYLIST_TRACK_NOT_PLAYABLE_TOAST,
} from "src/constants/playlistPlaybackCopy.constants";
import { PUBLIC_RELEASE_NO_PLAYABLE_TRACKS_INFO_TOOLTIP } from "src/constants/publicReleaseListen.constants";
import {
  PUBLIC_SHARE_UNAVAILABLE_BODY,
  PUBLIC_SHARE_UNAVAILABLE_HOME_LINK_LABEL,
  PUBLIC_SHARE_UNAVAILABLE_SAMPLE_LINK,
  type PublicShareUnavailableKind,
  publicShareUnavailableHeading,
  publicShareUnavailableLoginFeature,
  publicShareUnavailableMetadataDescription,
  publicShareUnavailablePageTitle,
} from "src/constants/publicShareUnavailable.constants";
import {
  formatSimilarReleaseCountLabel,
  formatSimilarReleasePageLabel,
  RELEASE_SIMILAR_COUNT_TOOLTIP,
  RELEASE_SIMILAR_PAGE_NEXT_ARIA_LABEL,
  RELEASE_SIMILAR_PAGE_PREV_ARIA_LABEL,
  RELEASE_SIMILAR_SIDEBAR_SUBTITLE,
  RELEASE_SIMILAR_SIDEBAR_TITLE,
} from "src/constants/releaseSimilarSidebar.constants";
import {
  SENTRY_USER_FEEDBACK_DIALOG_DESCRIPTION,
  SENTRY_USER_FEEDBACK_SUCCESS_TOAST_MESSAGE,
} from "src/constants/sentryUserFeedbackForm.constants";
import {
  SETTINGS_COMPLETE_LOGOUT_DIALOG_MESSAGE,
  SETTINGS_COMPLETE_LOGOUT_PANEL_DESCRIPTION,
  SETTINGS_EMAIL_FIELD_DESCRIPTION,
  SETTINGS_MARKETING_EMAILS_DESCRIPTION,
  SETTINGS_SUPPORT_PANEL_DESCRIPTION,
} from "src/constants/settingsCopy.constants";
import {
  buildSupportProjectToastTitle,
  SUPPORT_PROJECT_TOAST_AFTER_COLLECTION_ASK_DESCRIPTION,
  SUPPORT_PROJECT_TOAST_AFTER_FIRST_PLAYLIST_DESCRIPTION,
  SUPPORT_PROJECT_TOAST_AFTER_FIRST_PUBLIC_SHARE_DESCRIPTION,
  SUPPORT_PROJECT_TOAST_AFTER_FIRST_SAVED_VIEW_DESCRIPTION,
  SUPPORT_PROJECT_TOAST_DESCRIPTION,
} from "src/constants/supportProjectToast.constants";
import {
  TRACK_YOUTUBE_OVERRIDE_DISCOGS_RESET_CLEARED_TOAST,
  TRACK_YOUTUBE_OVERRIDE_DISCOGS_RESET_FETCH_ERROR_TOAST,
  TRACK_YOUTUBE_OVERRIDE_DISCOGS_RESET_LABEL,
  TRACK_YOUTUBE_OVERRIDE_DISCOGS_RESET_LOADING_LABEL,
  TRACK_YOUTUBE_OVERRIDE_DISCOGS_RESET_SUCCESS_TOAST,
  TRACK_YOUTUBE_OVERRIDE_SAVE_ERROR_TOAST,
} from "src/constants/trackYoutubeOverrideCopy.constants";
import { welcomeSignupEmailCopy } from "src/constants/welcomeSignupEmailCopy.constants";
import {
  resolveWhatsNewBulletText,
  WHATS_NEW_MODAL_TITLE,
  WHATS_NEW_NAV_LABEL,
  WHATS_NEW_OTHER_IMPROVEMENTS,
  WHATS_NEW_RELEASES,
} from "src/constants/whatsNew.constants";

export type UserFacingCopyEntry = LoginPageCopyEntry;

const PUBLIC_SHARE_UNAVAILABLE_KINDS = [
  "crate",
  "playlist",
] as const satisfies readonly PublicShareUnavailableKind[];

const MARKETING_BULLETS = [
  { id: "marketing.filter", bullet: MARKETING_FILTER_BULLET },
  { id: "marketing.insights", bullet: MARKETING_COLLECTION_INSIGHTS_BULLET },
  { id: "marketing.playlist", bullet: MARKETING_PLAYLIST_BULLET },
  {
    id: "marketing.playlistPublicPage",
    bullet: MARKETING_PLAYLIST_BULLET_PUBLIC_PAGE,
  },
  {
    id: "marketing.crateGeneric",
    bullet: MARKETING_CRATE_ORGANIZE_BULLET_GENERIC,
  },
  { id: "marketing.crateDemo", bullet: MARKETING_CRATE_ORGANIZE_BULLET },
  { id: "marketing.mosaic", bullet: MARKETING_MOSAIC_BULLET },
] as const;

export const getUserFacingCopyEntries = (
  siteName: string,
): UserFacingCopyEntry[] => {
  const entries: UserFacingCopyEntry[] = [
    ...getLoginPageCopyEntries(siteName),
    ...MARKETING_BULLETS.flatMap(({ id, bullet }) => [
      {
        id: `${id}.label`,
        text: bullet.label,
        source: "marketingPublicCopy.ts",
      },
      {
        id: `${id}.text`,
        text: bullet.text,
        source: "marketingPublicCopy.ts",
      },
    ]),
    {
      id: "support.toastTitle",
      text: buildSupportProjectToastTitle(siteName),
      source: "supportProjectToast.constants.ts",
    },
    {
      id: "support.toastDescription",
      text: SUPPORT_PROJECT_TOAST_DESCRIPTION,
      source: "supportProjectToast.constants.ts",
    },
    {
      id: "support.toastDescription.collectionAsk",
      text: SUPPORT_PROJECT_TOAST_AFTER_COLLECTION_ASK_DESCRIPTION,
      source: "supportProjectToast.constants.ts",
    },
    {
      id: "support.toastDescription.firstPlaylist",
      text: SUPPORT_PROJECT_TOAST_AFTER_FIRST_PLAYLIST_DESCRIPTION,
      source: "supportProjectToast.constants.ts",
    },
    {
      id: "support.toastDescription.firstSavedView",
      text: SUPPORT_PROJECT_TOAST_AFTER_FIRST_SAVED_VIEW_DESCRIPTION,
      source: "supportProjectToast.constants.ts",
    },
    {
      id: "support.toastDescription.firstPublicShare",
      text: SUPPORT_PROJECT_TOAST_AFTER_FIRST_PUBLIC_SHARE_DESCRIPTION,
      source: "supportProjectToast.constants.ts",
    },
    {
      id: "email.accountCaptureToastTitle",
      text: EMAIL_ACCOUNT_CAPTURE_TOAST_TITLE,
      source: "emailAccountToast.constants.ts",
    },
    {
      id: "email.accountCaptureToastDescription",
      text: EMAIL_ACCOUNT_CAPTURE_TOAST_DESCRIPTION,
      source: "emailAccountToast.constants.ts",
    },
    {
      id: "email.accountCaptureToastActionLabel",
      text: EMAIL_ACCOUNT_CAPTURE_TOAST_ACTION_LABEL,
      source: "emailAccountToast.constants.ts",
    },
    {
      id: "whatsNew.navLabel",
      text: WHATS_NEW_NAV_LABEL,
      source: "whatsNew.constants.ts",
    },
    {
      id: "whatsNew.modalTitle",
      text: WHATS_NEW_MODAL_TITLE,
      source: "whatsNew.constants.ts",
    },
    {
      id: "whatsNew.otherImprovements",
      text: WHATS_NEW_OTHER_IMPROVEMENTS,
      source: "whatsNew.constants.ts",
    },
    ...WHATS_NEW_RELEASES.flatMap((release) =>
      release.highlights.map((bullet) => ({
        id: `whatsNew.bullet.${bullet.id}`,
        text: resolveWhatsNewBulletText(
          bullet,
          DEFAULT_COLLECTION_COMMAND_SHORTCUT_DISPLAY,
        ),
        source: "whatsNew.constants.ts",
      })),
    ),
    {
      id: "contact.navLabel",
      text: CONTACT_NAV_LABEL,
      source: "contactForm.constants.ts",
    },
    {
      id: "contact.pageTitle",
      text: CONTACT_FORM_PAGE_TITLE,
      source: "contactForm.constants.ts",
    },
    {
      id: "contact.pageLede",
      text: CONTACT_FORM_PAGE_LEDE,
      source: "contactForm.constants.ts",
    },
    {
      id: "contact.successToast",
      text: CONTACT_FORM_SUCCESS_TOAST_MESSAGE,
      source: "contactForm.constants.ts",
    },
    {
      id: "contact.emailTileBody",
      text: CONTACT_PAGE_EMAIL_TILE_BODY,
      source: "contactForm.constants.ts",
    },
    {
      id: "contact.bugTileBody",
      text: CONTACT_PAGE_BUG_REPORT_TILE_BODY,
      source: "contactForm.constants.ts",
    },
    ...CONTACT_PAGE_LINK_TILES.map((tile) => ({
      id: `contact.pageTile.${tile.id}.body`,
      text: tile.body,
      source: "contactPageLinks.constants.ts",
    })),
    {
      id: "contact.receivedEmailSubject",
      text: CONTACT_FORM_RECEIVED_EMAIL_SUBJECT,
      source: "contactFormEmailCopy.constants.ts",
    },
    {
      id: "contact.receivedEmailBody",
      text: contactFormReceivedEmailCopy.body,
      source: "contactFormEmailCopy.constants.ts",
    },
    {
      id: "contact.receivedEmailFootnote",
      text: contactFormReceivedEmailCopy.footnote,
      source: "contactFormEmailCopy.constants.ts",
    },
    {
      id: "about.pageBody",
      text: ABOUT_PAGE_BODY,
      source: "about.constants.ts",
    },
    {
      id: "faq.pageTitle",
      text: FAQ_PAGE_TITLE,
      source: "faq.constants.ts",
    },
    {
      id: "faq.pageLede",
      text: FAQ_PAGE_LEDE,
      source: "faq.constants.ts",
    },
    ...SITE_FAQ_ENTRIES.flatMap((entry) => [
      {
        id: `faq.${entry.id}.question`,
        text: entry.question,
        source: "faq.constants.ts",
      },
      {
        id: `faq.${entry.id}.answer`,
        text: entry.answer,
        source: "faq.constants.ts",
      },
      ...(entry.seeAlso ?? []).map((link, index) => ({
        id: `faq.${entry.id}.seeAlso.${index}`,
        text: link.label,
        source: "faq.constants.ts",
      })),
    ]),
    {
      id: "about.whyHeading",
      text: ABOUT_WHY_HEADING,
      source: "about.constants.ts",
    },
    ...ABOUT_WHY_PARAGRAPHS.map((paragraph, index) => ({
      id: `about.whyBody.${index}`,
      text: paragraph,
      source: "about.constants.ts",
    })),
    {
      id: "about.whySignoff",
      text: ABOUT_WHY_SIGNOFF,
      source: "about.constants.ts",
    },
    {
      id: "about.legalTileBody",
      text: ABOUT_LEGAL_TILE_BODY,
      source: "about.constants.ts",
    },
    {
      id: "about.githubTileTitle",
      text: ABOUT_GITHUB_TILE_TITLE,
      source: "about.constants.ts",
    },
    {
      id: "about.githubTileBody",
      text: ABOUT_GITHUB_TILE_BODY,
      source: "about.constants.ts",
    },
    {
      id: "about.donationBody",
      text: ABOUT_DONATION_BODY,
      source: "about.constants.ts",
    },
    {
      id: "donate.productDescription",
      text: DONATION_PRODUCT.description,
      source: "donate.constants.ts",
    },
    {
      id: "settings.completeLogoutPanel",
      text: SETTINGS_COMPLETE_LOGOUT_PANEL_DESCRIPTION,
      source: "settingsCopy.constants.ts",
    },
    {
      id: "settings.supportPanel",
      text: SETTINGS_SUPPORT_PANEL_DESCRIPTION,
      source: "settingsCopy.constants.ts",
    },
    {
      id: "settings.emailField",
      text: SETTINGS_EMAIL_FIELD_DESCRIPTION,
      source: "settingsCopy.constants.ts",
    },
    {
      id: "settings.marketingEmails",
      text: SETTINGS_MARKETING_EMAILS_DESCRIPTION,
      source: "settingsCopy.constants.ts",
    },
    {
      id: "email.welcomeBody",
      text: welcomeSignupEmailCopy.body,
      source: "welcomeSignupEmailCopy.constants.ts",
    },
    {
      id: "settings.completeLogoutDialog",
      text: SETTINGS_COMPLETE_LOGOUT_DIALOG_MESSAGE,
      source: "settingsCopy.constants.ts",
    },
    {
      id: "dashboard.duplicatesEmpty",
      text: DUPLICATES_EMPTY_TITLE,
      source: "dashboardCopy.constants.ts",
    },
    {
      id: "dashboard.playbackLede",
      text: DASHBOARD_PLAYBACK_SECTION_LEDE,
      source: "dashboardCopy.constants.ts",
    },
    {
      id: "cookieConsent.title",
      text: COOKIE_CONSENT_TITLE,
      source: "cookieConsentCopy.constants.ts",
    },
    {
      id: "cookieConsent.description",
      text: COOKIE_CONSENT_DESCRIPTION,
      source: "cookieConsentCopy.constants.ts",
    },
    {
      id: "sentry.feedbackSuccessToast",
      text: SENTRY_USER_FEEDBACK_SUCCESS_TOAST_MESSAGE,
      source: "sentryUserFeedbackForm.constants.ts",
    },
    {
      id: "collectionCommand.feedbackSentryDeliveryFailedToast",
      text: COLLECTION_COMMAND_FEEDBACK_SENTRY_DELIVERY_FAILED_MESSAGE(
        "example-id",
      ),
      source: "collectionCommand.constants.ts",
    },
    {
      id: "collectionCommand.setListPickReportTrainingNote",
      text: COLLECTION_COMMAND_SET_LIST_PICK_REPORT_TRAINING_NOTE,
      source: "collectionCommand.constants.ts",
    },
    {
      id: "sentry.feedbackDialogDescription",
      text: SENTRY_USER_FEEDBACK_DIALOG_DESCRIPTION,
      source: "sentryUserFeedbackForm.constants.ts",
    },
    {
      id: "publicRelease.noPlayableTracksTooltip",
      text: PUBLIC_RELEASE_NO_PLAYABLE_TRACKS_INFO_TOOLTIP,
      source: "publicReleaseListen.constants.ts",
    },
    {
      id: "publicShareUnavailable.body",
      text: PUBLIC_SHARE_UNAVAILABLE_BODY,
      source: "publicShareUnavailable.constants.ts",
    },
    {
      id: "publicShareUnavailable.homeLink",
      text: PUBLIC_SHARE_UNAVAILABLE_HOME_LINK_LABEL,
      source: "publicShareUnavailable.constants.ts",
    },
    ...PUBLIC_SHARE_UNAVAILABLE_KINDS.flatMap((kind) => {
      const feature = publicShareUnavailableLoginFeature(kind);
      const sample = PUBLIC_SHARE_UNAVAILABLE_SAMPLE_LINK[kind];
      return [
        {
          id: `publicShareUnavailable.heading.${kind}`,
          text: publicShareUnavailableHeading(kind),
          source: "publicShareUnavailable.constants.ts",
        },
        {
          id: `publicShareUnavailable.metadataDescription.${kind}`,
          text: publicShareUnavailableMetadataDescription(kind),
          source: "publicShareUnavailable.constants.ts",
        },
        {
          id: `publicShareUnavailable.pageTitle.${kind}`,
          text: publicShareUnavailablePageTitle(kind),
          source: "publicShareUnavailable.constants.ts",
        },
        {
          id: `publicShareUnavailable.feature.${kind}.teaserHeading`,
          text: feature.title,
          source: "loginFeatures.constants.ts",
        },
        {
          id: `publicShareUnavailable.feature.${kind}.teaserBody`,
          text: feature.description,
          source: "loginFeatures.constants.ts",
        },
        {
          id: `publicShareUnavailable.feature.${kind}.sampleLinkLabel`,
          text: sample.sampleLinkLabel,
          source: "publicShareUnavailable.constants.ts",
        },
      ];
    }),
    {
      id: "playlist.skippedNotInCollectionToast",
      text: formatPlaylistSkippedNotInCollectionToast(2),
      source: "playlistPlaybackCopy.constants.ts",
    },
    {
      id: "playlist.trackNotPlayableToast",
      text: PLAYLIST_TRACK_NOT_PLAYABLE_TOAST,
      source: "playlistPlaybackCopy.constants.ts",
    },
    {
      id: "trackYoutubeOverride.discogsResetLabel",
      text: TRACK_YOUTUBE_OVERRIDE_DISCOGS_RESET_LABEL,
      source: "trackYoutubeOverrideCopy.constants.ts",
    },
    {
      id: "trackYoutubeOverride.discogsResetLoadingLabel",
      text: TRACK_YOUTUBE_OVERRIDE_DISCOGS_RESET_LOADING_LABEL,
      source: "trackYoutubeOverrideCopy.constants.ts",
    },
    {
      id: "trackYoutubeOverride.discogsResetSuccessToast",
      text: TRACK_YOUTUBE_OVERRIDE_DISCOGS_RESET_SUCCESS_TOAST,
      source: "trackYoutubeOverrideCopy.constants.ts",
    },
    {
      id: "trackYoutubeOverride.discogsResetClearedToast",
      text: TRACK_YOUTUBE_OVERRIDE_DISCOGS_RESET_CLEARED_TOAST,
      source: "trackYoutubeOverrideCopy.constants.ts",
    },
    {
      id: "trackYoutubeOverride.discogsResetFetchErrorToast",
      text: TRACK_YOUTUBE_OVERRIDE_DISCOGS_RESET_FETCH_ERROR_TOAST,
      source: "trackYoutubeOverrideCopy.constants.ts",
    },
    {
      id: "trackYoutubeOverride.saveErrorToast",
      text: TRACK_YOUTUBE_OVERRIDE_SAVE_ERROR_TOAST,
      source: "trackYoutubeOverrideCopy.constants.ts",
    },
    {
      id: "releaseSimilar.sidebarTitle",
      text: RELEASE_SIMILAR_SIDEBAR_TITLE,
      source: "releaseSimilarSidebar.constants.ts",
    },
    {
      id: "releaseSimilar.sidebarSubtitle",
      text: RELEASE_SIMILAR_SIDEBAR_SUBTITLE,
      source: "releaseSimilarSidebar.constants.ts",
    },
    {
      id: "releaseSimilar.pagePrevAriaLabel",
      text: RELEASE_SIMILAR_PAGE_PREV_ARIA_LABEL,
      source: "releaseSimilarSidebar.constants.ts",
    },
    {
      id: "releaseSimilar.pageNextAriaLabel",
      text: RELEASE_SIMILAR_PAGE_NEXT_ARIA_LABEL,
      source: "releaseSimilarSidebar.constants.ts",
    },
    {
      id: "releaseSimilar.pageLabel",
      text: formatSimilarReleasePageLabel(0, 4),
      source: "releaseSimilarSidebar.constants.ts",
    },
    {
      id: "releaseSimilar.countTooltip",
      text: RELEASE_SIMILAR_COUNT_TOOLTIP,
      source: "releaseSimilarSidebar.constants.ts",
    },
    {
      id: "releaseSimilar.countLabel",
      text: formatSimilarReleaseCountLabel(12),
      source: "releaseSimilarSidebar.constants.ts",
    },
  ];

  return entries;
};

export const USER_FACING_COPY_SOURCE_FILES = [
  ...LOGIN_PAGE_COPY_SOURCE_FILES,
  "src/constants/userFacingCopy.registry.ts",
  "src/constants/marketingPublicCopy.ts",
  "src/constants/supportProjectToast.constants.ts",
  "src/constants/emailAccountToast.constants.ts",
  "src/constants/about.constants.ts",
  "src/constants/contactForm.constants.ts",
  "src/constants/contactFormEmailCopy.constants.ts",
  "src/constants/contactPageLinks.constants.ts",
  "src/constants/donate.constants.ts",
  "src/constants/settingsCopy.constants.ts",
  "src/constants/welcomeSignupEmailCopy.constants.ts",
  "src/constants/dashboardCopy.constants.ts",
  "src/constants/cookieConsentCopy.constants.ts",
  "src/constants/sentryUserFeedbackForm.constants.ts",
  "src/constants/collectionCommand.constants.ts",
  "src/constants/publicReleaseListen.constants.ts",
  "src/constants/publicShareUnavailable.constants.ts",
  "src/constants/playlistPlaybackCopy.constants.ts",
  "src/constants/trackYoutubeOverrideCopy.constants.ts",
  "src/constants/releaseSimilarSidebar.constants.ts",
  "src/constants/whatsNew.constants.ts",
  "src/components/ReleaseSimilarSidebar/ReleaseSimilarSidebar.component.tsx",
  "src/components/SupportProjectToast/supportProjectToast.tsx",
  "src/components/About/AboutDonationSection.component.tsx",
  "src/components/CookieConsentBanner/CookieConsentBanner.component.tsx",
  "src/components/Settings/SettingsClient.component.tsx",
  "src/components/Settings/SettingsSectionPanels.component.tsx",
  "src/components/Dashboard/DuplicatesList.component.tsx",
  "src/utils/dashboardStory.ts",
] as const;
