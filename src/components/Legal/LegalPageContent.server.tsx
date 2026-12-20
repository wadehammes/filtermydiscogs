import classNames from "classnames";
import { Suspense } from "react";
import {
  ABOUT_DATA_DELETION_ITEMS,
  ABOUT_ELASTIC_LICENSE_URL,
  ABOUT_GITHUB_LICENSE_URL,
  ABOUT_GITHUB_LINKS,
  ABOUT_SUPPORT_EMAIL,
} from "src/constants/about.constants";
import { LEGAL_PAGE_MAIN_LABEL } from "src/constants/accessibilityLabels.constants";
import { CLEAR_ALL_DATA_ACTION_LABEL } from "src/constants/clearData.constants";
import { SITE_NAME } from "src/constants/siteMetadata";
import accessibilityStyles from "src/styles/modules/accessibility.module.css";
import marketingPublicPage from "src/styles/modules/marketing-public-page.module.css";
import styles from "./Legal.module.css";
import { LegalDataManagementActions } from "./LegalDataManagementActions.client";

export const LegalPageContent = () => {
  return (
    <main
      className={marketingPublicPage.page}
      data-testid="fmdLegal"
      aria-labelledby="legal-page-title"
    >
      <div className={marketingPublicPage.pageInner}>
        <div className={styles.content} data-prose>
          <h1
            id="legal-page-title"
            className={accessibilityStyles.visuallyHidden}
          >
            {LEGAL_PAGE_MAIN_LABEL}
          </h1>
          <section data-prose-section>
            <h2>Terms of Service</h2>
            <p>
              {SITE_NAME} is a free tool for browsing and organizing your
              Discogs collection. It stays in continuous beta: features change
              often and bugs are expected. These terms describe how the app
              works and what to expect.
            </p>
            <ul>
              <li>
                The app is provided as-is. I do my best to keep it running
                smoothly, but I can&apos;t guarantee it will always be available
                or error-free.
              </li>
              <li>
                Found a bug? Open a{" "}
                <a
                  href={ABOUT_GITHUB_LINKS.issues}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  GitHub issue
                </a>{" "}
                with steps to reproduce when you can. Ideas and feedback belong
                in{" "}
                <a
                  href={ABOUT_GITHUB_LINKS.discussions}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  GitHub Discussions
                </a>
                , or email{" "}
                <a href={`mailto:${ABOUT_SUPPORT_EMAIL}`}>
                  {ABOUT_SUPPORT_EMAIL}
                </a>
                .
              </li>
              <li>
                Most of the time the app only reads your Discogs collection.
                When you add, edit, or clear release notes here, those changes
                are saved to your Discogs account through the Discogs API. They
                are not stored in my database. Deleting your {SITE_NAME} account
                below does not undo note changes you already saved on Discogs.
              </li>
              <li>
                The app does not add or remove releases from your collection.
                Note edits apply only to text fields you choose to change on
                releases you already own.
              </li>
              <li>
                Please keep your Discogs account credentials secure. You are
                responsible for activity on your Discogs account.
              </li>
              <li>
                Sign-in uses OAuth, so I never see your Discogs password. Your
                login stays between you and Discogs.
              </li>
              <li>
                You can revoke the app&apos;s access anytime in your Discogs
                account settings.
              </li>
              <li>
                Features may change over time, and I may need to take the
                service offline for maintenance or other reasons.
              </li>
              <li>
                The app is free today. If that ever changes (for example, paid
                features or subscriptions), I&apos;ll explain the change before
                it applies to you.
              </li>
              <li>
                Optional one-time donations on the About page are processed by
                Stripe. I do not store your card details; Stripe handles payment
                under its own terms.
              </li>
              <li>
                Source for {SITE_NAME} is available under the Elastic License
                2.0. You may contribute on GitHub, but you may not offer
                substantially the same product as a hosted or managed service to
                others. See{" "}
                <a href="#software">Software &amp; intellectual property</a>.
              </li>
            </ul>
          </section>

          <section data-prose-section>
            <h2>Privacy Policy</h2>
            <p>
              I don&apos;t sell your data or run ads against it. This section
              describes what the app stores, where it lives, and why.
            </p>
            <h3>What I Collect</h3>
            <ul>
              <li>
                <strong>Sign-in:</strong> OAuth 1.0a with Discogs. I never see
                your password. Session tokens are stored in httpOnly cookies so
                the server can call Discogs on your behalf; page JavaScript
                cannot read them.
              </li>
              <li>
                <strong>Your collection:</strong> Release data, including notes,
                comes from the Discogs API. It is cached in your browser to keep
                the app responsive. After a full load, a copy may live in
                IndexedDB on this device so return visits can skip
                re-downloading every page; on sign-in we re-check collection
                size with Discogs and clear the cache if your collection has
                changed. We may also store your collection size in localStorage
                (not the releases themselves) to speed up pagination.
              </li>
              <li>
                <strong>Notes you edit:</strong> When you save notes in the app,
                that text passes through my server to the Discogs API. I do not
                store note content in Postgres.
              </li>
              <li>
                <strong>Crates and playlists:</strong> Crate and playlist names,
                crate release membership, and playlist track rows are stored in
                Postgres so they persist between sessions.
              </li>
              <li>
                <strong>In-app playback:</strong> Per-track play and listen
                counts (plus basic track labels) are stored in Postgres. On
                repeat on the dashboard shows both; release tracklists show
                listen counts only. Counts increment when playback actually
                starts or you resume from pause, not when a paused session
                reopens after a page refresh. This is separate from optional
                Google Tag Manager analytics below.
              </li>
              <li>
                <strong>Account preferences</strong> (when you&apos;re signed
                in): theme, square-corners preference, default view (grid or
                table), whether to remember filter selections, whether to
                auto-play when adding to an empty queue, whether to extend the
                playback queue with similar releases from your collection when
                up next runs low (opt-in; default off), collection command
                palette enable and keyboard shortcut, your analytics cookie
                choice (when set), named saved views from the Views menu on
                Collection, and, when enabled, saved filter and sort choices
                (styles, years, formats, sort order, genre/style, format, and
                release year match mode, and search text). These sync across
                browsers; your full collection is not stored in Postgres.
              </li>
              <li>
                <strong>Email contact</strong> (optional): a confirmed email
                address and whether you opt in to occasional product and
                marketing mail (for example product news and app updates). On
                login, I may copy the email from your Discogs profile into your
                account when you have not set one in Settings; that
                Discogs-sourced address is treated as confirmed for account
                mail. If you add or change an email in Settings, I send a
                verification link by email; until you confirm, the new address
                is stored as pending, marketing mail stays off, and I keep only
                a hashed verification token and expiry on your account (not the
                link text). When you first connect a new account and a confirmed
                address is on file, I may send one transactional welcome message
                (not marketing). I store a flag on your account so that message
                is not sent again. Marketing email is sent only after
                confirmation and when you opt in.
              </li>
              <li>
                <strong>Error monitoring:</strong> To diagnose bugs, the app may
                send error reports and limited performance data to Sentry when
                something fails in your browser or on the server. This is
                operational monitoring, not marketing analytics, and is separate
                from the optional Google Tag Manager analytics choice in
                Settings.
              </li>
              <li>
                <strong>Session replay (Sentry):</strong> On a sample of visits
                (about 10% in production, and when an error is captured), Sentry
                may record a short replay of how you used the app. On-screen
                text and form fields are masked, and images and video are not
                recorded. Replays help me see what led to a problem. If you use
                Submit bug report in the account menu, your feedback may include
                a replay from your session along with any screenshot you attach.
              </li>
              <li>
                <strong>Collection Ask:</strong> On Collection, prompts you run
                are sent through my server to an AI provider (Vercel AI Gateway)
                to suggest filters, saved views, crates, or set lists. I do not
                store those prompts in Postgres for normal use. A short list of
                recent prompts may be kept in localStorage on this device until
                you delete your account or clear stored data. If you use Report
                command issue or Report pick on a set list, I store the prompt,
                the model output snapshot, your category, and any note in
                Postgres (removed when you delete your account) and may send a
                summary to Sentry so I can fix bugs and improve Ask.
              </li>
            </ul>
            <h3>What I Do With It</h3>
            <ul>
              <li>
                Collection data powers browsing, search, and filters in the app.
              </li>
              <li>
                Note edits are sent to Discogs on your behalf. I don&apos;t
                analyze note text or keep a separate copy in my database.
              </li>
              <li>
                Collection pages flow through your browser and my API routes,
                which proxy Discogs. Crates and account preferences are saved to
                Postgres so they survive when you close the tab.
              </li>
              <li>
                Theme, view, filter, playback, and analytics cookie preferences
                are also kept in your browser for fast loads on this device.
                When you&apos;re signed in, changes sync to your account.
              </li>
              <li>
                You can delete your {SITE_NAME} account with &quot;
                {CLEAR_ALL_DATA_ACTION_LABEL}&quot; below. That permanently
                removes crates, playlists, in-app playback stats, and saved
                preferences from the database and clears local app data in this
                browser. It does not delete or change your Discogs account,
                collection, or notes. You&apos;d manage those on Discogs itself.
              </li>
            </ul>
            <h3 id="cookies">Cookies & Storage</h3>
            <ul>
              <li>
                <strong>Essential cookies:</strong> HttpOnly cookies hold your
                OAuth session so you stay logged in without exposing tokens to
                JavaScript. These are required for the app to work and do not
                need separate consent.
              </li>
              <li>
                <strong>Local storage:</strong> Theme, default view, filter and
                sort selections (when &quot;Remember filter selections&quot; is
                on), your analytics cookie choice, in-progress playback (current
                track and upcoming queue), remembered collection size for faster
                loading, recent collection command prompts, and similar UI
                state. When you&apos;re logged in, the same preferences are also
                stored on the server (see above). <strong>IndexedDB:</strong>{" "}
                After your collection finishes loading, a cached copy of those
                pages may be stored on this device to speed up return visits
                until your Discogs collection size changes or you delete your{" "}
                {SITE_NAME} account.
              </li>
              <li>
                <strong>Optional analytics:</strong> When you opt in, Google Tag
                Manager may set analytics cookies to measure page views and
                basic interactions. Analytics does not run until you accept. You
                can change your choice anytime in Settings under Privacy, or use
                Essential only on the consent banner.
              </li>
            </ul>
            <h3>Third parties</h3>
            <ul>
              <li>
                The app uses the Discogs API for your collection and notes.
                Discogs&apos; own terms and privacy policy apply to that
                relationship.
              </li>
              <li>
                If you opt in to analytics, Google Tag Manager may set cookies;
                Google&apos;s privacy policy applies there.
              </li>
              <li>
                Cover images are proxied for performance and cached briefly;
                they are not permanently stored on my servers.
              </li>
              <li>
                When error monitoring is enabled, Sentry processes error
                reports, performance traces, session replays, and optional
                bug-report submissions (including screenshots you choose to
                attach).{" "}
                <a
                  href="https://sentry.io/privacy/"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Sentry&apos;s privacy policy
                </a>{" "}
                applies.
              </li>
              <li>
                One-time donations use Stripe; Stripe&apos;s terms and privacy
                policy apply to checkout.
              </li>
              <li>
                Transactional email (for example a one-time welcome message
                after you connect Discogs, or an address-verification link when
                you change email in Settings) is delivered through Resend when
                configured.{" "}
                <a
                  href="https://resend.com/legal/privacy-policy"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Resend&apos;s privacy policy
                </a>{" "}
                applies.
              </li>
            </ul>
          </section>

          <section id="software" data-prose-section>
            <h2>Software &amp; intellectual property</h2>
            <p>
              The {SITE_NAME} source is published on GitHub under the Elastic
              License 2.0. That is source available licensing: you can use,
              study, modify, and contribute, but this is not OSI open source
              (for example, MIT).
            </p>
            <ul>
              <li>
                You may not provide the software to third parties as a hosted or
                managed service where they get a substantial set of its
                features. Personal or internal use, forks, and pull requests are
                fine within the license. Full terms:{" "}
                <a
                  href={ABOUT_GITHUB_LICENSE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  LICENSE
                </a>{" "}
                in the repository and the{" "}
                <a
                  href={ABOUT_ELASTIC_LICENSE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Elastic License 2.0
                </a>{" "}
                summary.
              </li>
              <li>
                The <strong>{SITE_NAME}</strong> brand name and related branding
                are reserved (I have not registered them as trademarks). They
                are not licensed for use with third-party products or services
                except as allowed by applicable law.
              </li>
              <li>
                Discogs is a trademark of its respective owners. This app is not
                affiliated with or endorsed by Discogs.
              </li>
            </ul>
          </section>

          <section
            id="data-management"
            className={classNames(styles.dataManagementPanel)}
            data-prose-section
          >
            <h2>Data Management</h2>
            <p>
              If you want a clean slate in {SITE_NAME}, &quot;
              {CLEAR_ALL_DATA_ACTION_LABEL}&quot; removes the following:
            </p>
            <ul>
              {ABOUT_DATA_DELETION_ITEMS.map((item) => (
                <li key={item}>{item}</li>
              ))}
              <li>
                In-memory caches for the current session, including your loaded
                collection
              </li>
              <li>
                Your Discogs collection and any notes saved there are unchanged.
                You can still view and edit them on Discogs or after you sign in
                here again
              </li>
            </ul>
            <p>
              <strong>Please note:</strong> This signs you out and permanently
              deletes crates, playlists, and saved preferences from the
              database. Logging out without clearing data keeps your crates,
              playlists, and preferences. You can sign in again later. Helpful
              on a shared computer or when you want to reset this app only. It
              does not undo note edits on Discogs.
            </p>
            <Suspense fallback={null}>
              <div data-prose-actions>
                <LegalDataManagementActions />
              </div>
            </Suspense>
          </section>
        </div>
      </div>
    </main>
  );
};
