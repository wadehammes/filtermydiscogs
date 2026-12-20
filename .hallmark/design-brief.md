# FilterMyDisco.gs · Hallmark design brief

**Hallmark · v2.0.0 · custom · full marketing (layout preserved)**

## Picks

- **Redesign** · full marketing · 5 routes (`/`, `/about`, `/faq`, `/contact`, `/legal` light touch)
- **Depth** · composition + system voice inside **existing layouts**; no collection/modal/settings pass in this layer
- **Idea** · Treat the collection like inspectable infrastructure: filters, Ask, caches, and playback read as instrument output, not lifestyle vinyl marketing.
- **Look** · `data-theme` palettes unchanged; voice via type rhythm, label grammar, and product capture — cool neutral ink, signal = existing `--link` / `--primary`, DM Sans display + body, JetBrains Mono **only** for filter syntax / literals (not section labels)
- **Vibe** · technical · indexed metadata · command-line ask · queue state
- **Job** · sign up (anatomy: OAuth connect) · genre atmospheric · tone technical
- **Chrome** · keep `PublicAuthLayout` grid and header structure; refine nav label casing and footer density only
- **Hero** · keep split intro + `LoginPreviewDemo`; posture **Settled** at desktop (copy left, product right) — headline + one sentence + connect visible at 1280×800
- **Signature** · live product preview (filters + release grid + playback affordance) — already on `/`; sharpen framing as “the instrument,” not decorative chrome
- **Sections (/)** · Hero (connect + preview) · Named capabilities (replace eyebrow feature grid) · Public share teaser · Bottom connect band · Footer
- **Material** · real: OAuth, demo video, public sample playlist/crate paths, registry copy, GitHub · pictures: `LoginPreviewDemo`, optional fresh `capture.mjs` stills · absent: invented metrics, logo wall, testimonials
- **Keeps** · all routes/handlers/`data-testid` · theme picker + `src/styles/themes/*` · layout grids (login 2-col, marketing max-widths) · multi-theme tokens
- **Files (planned)** · edit: `Login*`, `LoginFeatureRow`, `About*`, `Faq*`, `Contact*`, `PublicAuthHeader`, `PageFooter*`, `typography.module.css` (or marketing-only parallel), `loginPageCopy.registry`, marketing `*.module.css` · create: optional `marketingLabels.module.css` · delete: none
- **Sweep** · `pnpm test:changed` + `pnpm lint:all` clean
- **Round 2** · public nav untracked · footer stats sentence-case sans + tighter desktop padding · hero chips dropped (looked interactive pre-login; preview demo carries filter UI)

## Three directions (custom)

| #            | Idea                                                                                    | Rejected because                                                                      |
| ------------ | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| A            | **Darkroom vinyl** — B&W sleeve macro, amber safelight, night listening                 | Fights user theme picker and default light `colors.css`; reads as separate brand      |
| B            | **Atelier catalogue** — serif display, limewash, objects on cotton stock                | Wrong tone vs your **technical** choice; competes with DM Sans equity                 |
| **C · ship** | **Collection instrument** — product capture, sentence-case labels, mono only for syntax | Matches job, keeps themes/layout, differentiates from generic Discogs companion pages |

## Hallmark audit (current marketing)

**Works · keep**

- Split hero with real `LoginPreviewDemo` (signature material already on-page)
- Token-driven CSS modules and `data-theme` system (`src/styles/themes/`)
- Public share deep links in login teaser (real wiring)
- Container caps (`90rem` hero, responsive type clamp)

**Reads generated (fix in this pass)**

| Tell                                                                                      | Where                                                                            | Hallmark gate |
| ----------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ------------- |
| Uppercase tracked mono “eyebrows” on features, FAQ, contact, dashboard marketing patterns | `typography.sectionEyebrow`, `LoginFeatureRow`, many `text-transform: uppercase` | 54, 67, 64    |
| `--transition-button: all`                                                                | `src/styles/themes/base.css:53`                                                  | 10a           |
| Feature block titled “Features” + long lede (generic SaaS skeleton)                       | `loginPageCopy.registry`                                                         | 8, 85         |
| Hero lead stacks many clauses before connect                                              | `SITE_HERO_LEAD`                                                                 | 58, 44b       |
| No `overflow-x: clip` on `html`/`body`                                                    | `src/styles/global/reset.css`                                                    | 34            |

**Not in scope for marketing-only pass** · logged-in table headers, badge uppercase, admin eyebrows (note for a later app-scope polish)

## Copy direction (technical, facts-only)

**Hero (target ≤ 12-word head + ≤ 12-word sentence)**

- Head (existing tagline is close): **Discover and play your Discogs collection** — keep or shorten to **Search, filter, and play your collection**
- One sentence: split current `heroLead` into hero sentence + below-fold capability list
- Primary action: unchanged Discogs connect

**Feature moments** (rename from “Features”; each row = verb + object, no eyebrow)

1. Filter stack — genre, style, format, year, saved views
2. Collection Ask — natural language → filters (⌘⇧K)
3. Playback queue — in-app listen with per-track overrides
4. Crates & playlists — stage, pack, publish public pages
5. Mosaic & dashboard — cover export + collection stats

Use constants/registry; tighten strings in PR with copy diff for owner review.

## Typography system (within existing fonts)

| Role             | Font                                         | Rule                                                 |
| ---------------- | -------------------------------------------- | ---------------------------------------------------- |
| Display / h1–h2  | DM Sans bold                                 | One weight, one colour                               |
| Body / lede      | DM Sans regular                              | ≥16px                                                |
| Marketing labels | DM Sans medium, **sentence case**, untracked | Replaces `sectionEyebrow` on public pages            |
| Syntax chips     | JetBrains Mono                               | Only for Ask examples, format counts, keyboard hints |

Add `marketingSectionLabel` (or repoint public components only) so logged-in UI can migrate later without a big-bang.

## Page notes

| Route      | Change                                                                                               |
| ---------- | ---------------------------------------------------------------------------------------------------- |
| `/`        | Hero copy budget; feature rows without eyebrows; optional “filter stack” mono chip row above preview |
| `/about`   | Same label grammar; lead with what it is + who built it (facts from existing copy)                   |
| `/faq`     | Accordion titles as questions (already); drop uppercase section dividers                             |
| `/contact` | Tile labels sentence case                                                                            |
| `/legal`   | Token/contrast pass only                                                                             |

## Implementation order

1. Global floor fixes: `overflow-x: clip`, `transition` token (specific properties)
2. Marketing label component/styles + swap on public components
3. `/` copy + feature row structure (tests via existing Login specs)
4. About, FAQ, Contact CSS/markup pass
5. `pnpm lint:all`, `pnpm test:changed`, marketing e2e smoke if copy/testids shift
6. Optional: `node hallmark/scripts/capture.mjs` against `localhost:6767` for refreshed stills

## Lock later

If this voice should survive theme deals: `lock the system` → root `design.md` mapping Hallmark rules to FMD token names (does not replace handbook CSS conventions).
