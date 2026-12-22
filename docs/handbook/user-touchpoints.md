# User touchpoints and e2e pairing

Lookup table for **what a person can do in the product** and which Playwright spec owns that behavior. Product *why* stays in [feature-guides/](feature-guides/README.md). Spec inventory stays in [platform.md → Playwright](platform.md#playwright-instant-navigation-tests).

When a row is **gap**, write a user-behavior e2e (roles, labels, outcomes) and **fix the product** if the spec is right ([testing.md](decisions/testing.md)). Jest still owns unit and component wiring.

## How to read a row

| Column | Meaning |
| ------ | ------- |
| Touchpoint | Screen, control, or URL a user can reach |
| Happy path | Intended successful use |
| Edge / anti-pattern | Rare, mistaken, or hostile use that should still be safe |
| E2E | Spec that asserts the outcome, or **gap** |

Coverage status:

| Status | Meaning |
| ------ | ------- |
| spec filename | Playwright asserts the user-visible outcome |
| **gap** | No e2e yet — add one before calling the flow covered |
| **blocked** | Needs live Discogs OAuth, Stripe, Resend, or admin env that e2e does not have |
| **jest** | Outcome is covered in component/hook specs; e2e still preferred for overlay/layout journeys |

## Area maps

| Area | Map |
| ---- | --- |
| Signed-out marketing, 404, consent | [user-touchpoints/public.md](user-touchpoints/public.md) |
| Public crate, playlist, release shares | [user-touchpoints/public-share.md](user-touchpoints/public-share.md) |
| Collection browse, filters, Ask, views | [user-touchpoints/collection.md](user-touchpoints/collection.md) |
| Release modal, queue, dock | [user-touchpoints/playback.md](user-touchpoints/playback.md) |
| Crates, playlists, dashboard, mosaic | [user-touchpoints/workspace.md](user-touchpoints/workspace.md) |
| Settings, session, What’s New, admin | [user-touchpoints/account.md](user-touchpoints/account.md) |

## Adding a touchpoint

1. Add the row to the matching area map in the same PR as the UI.
2. Pair it with an e2e in `e2e/` (or mark **blocked** with the missing env).
3. Prefer `getByRole` and existing helpers. Public share modals use [`runPublicShareReleaseModalSmoke`](../../e2e/helpers/publicShareReleaseModalSmoke.ts).
4. Keep each map file inside the handbook token budget.

## Related

- [conventions.md → Testing](conventions.md#testing)
- [platform.md → E2E MSW](platform.md#e2e-msw-register-new-client-api-fetches)
- [agent-workflow.md → Verification loops](agent-workflow.md#verification-loops-canonical)
