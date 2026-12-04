# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js (App Router), TypeScript, Prisma/Postgres, React Query, Jotai, deployed on Vercel. Local dev via `pnpm dev` / mise.

## Users

Collectors and enthusiasts with a Discogs library who want to search, filter, organize, and listen to their physical-media collection in a responsive web app—at home or when packing crates for gigs.

## Product Purpose

FilterMyDisco.gs connects to Discogs, syncs the user’s collection, and makes it easy to discover releases, build crates and playlists, queue in-app playback (YouTube resolves), and understand collection stats—without replacing Discogs as the source of truth for catalog data.

Success means fast return visits, trustworthy playback, and workflows (filters, saved views, public shares) that feel native to how collectors think about their shelves.

## Positioning

Deep Discogs OAuth integration plus collection-native features (Ask, crates, mosaic, insights, listen stats) in one signed-in experience—not a generic music player or a thin Discogs skin.

## Operating Context

Users authenticate with Discogs; collection data is cached locally (IndexedDB) for speed. Discogs outages are surfaced without signing the user out. Public links exist for crates, playlists, and release listen pages without requiring sign-in for listeners.

## Capabilities and Constraints

- Filters, saved views, search, card/list/random views, release modals, dashboard insights, mosaic export.
- Playback via YouTube embeds and user overrides; similar-release queue options; report wrong embeds (Sentry).
- Crates with sections, notes, checklist, public share; cross-release playlists with public links.
- Settings: theme, layout prefs, sync, analytics consent, optional email verification, Stripe donation, account deletion.
- Must respect Discogs API terms, OAuth identity on data routes, and existing handbook conventions for auth and UI patterns.
- Responsive: desktop sidebar vs mobile drawers.

## Brand Commitments

Product name **FilterMyDisco.gs** (filtermydisco.gs). Live at https://www.filtermydisco.gs. App icon and marketing copy in README; demo video on YouTube.

## Evidence on Hand

README feature list, handbook (`docs/handbook/`), demo video link, production deployment. Do not invent testimonials, pricing, or licensing beyond documented Stripe donation and public feature set.

## Product Principles

1. Collection-first: every feature serves finding and using *your* Discogs library.
2. Fast and offline-tolerant where caching helps; honest about Discogs dependency when sync fails.
3. Playback and sharing should work for signed-in owners and anonymous listeners on public links.
4. Preserve user data ownership (export/delete account; no fabricated collection content).
5. Accessibility and responsive layouts are default expectations, not add-ons.

## Accessibility & Inclusion

Follow project handbook CSS and component patterns (tokens, focus, mobile-first). No separate WCAG certification recorded; treat inclusive UI as a maintained product standard.