# Design system: FilterMyDisco.gs (`design-tokens.md`)

Repo-root engineering capstone (DS-3). Named **`design-tokens.md`** instead of `DESIGN.md` so it does not collide with **`design.md`** on case-insensitive filesystems (macOS/Windows).

Capstone reference for **tokens**, **typography roles**, and **where UI lives**. Brand voice, palette behavior, and section-label grammar stay in **[BRAND.md](./BRAND.md)**. The historical one-page voice lock **[design.md](./design.md)** remains valid; this file is the engineer-facing map after the `src/ui` extraction stack.

Handbook detail (imports, tests, gaps): **[docs/handbook/design-system.md](docs/handbook/design-system.md)**.

## Principles

1. **Shared chrome in `src/ui/`** — labeled controls, overlays, cards, notices, and other cross-feature surfaces ship as primitives under [`src/ui/`](src/ui/). Feature folders in [`src/components/`](src/components/) compose primitives and own layout only.
2. **Tokens before literals** — colors and padding in feature CSS use `var(--…)` (Stylelint `declaration-strict-value`). Define or extend tokens in [`src/styles/themes/`](src/styles/themes/), not in feature modules.
3. **No feature `composes` from `src/ui/`** — Turbopack does not merge composed classes onto feature exports. Apply primitive chrome in TSX via helper class joiners (`cardClasses`, `badgeClasses`, `iconButtonClasses`, …) or import shared modules from TSX (focus ring, text-action, filter-control).
4. **Themes stay user-selected** — FMD keeps Settings palette switching (`data-theme`). Do not hard-code a single marketing palette; semantic tokens in [`colors.css`](src/styles/themes/colors.css) adapt per theme.

## Token layers

| Layer | Location | Role |
| ----- | -------- | ---- |
| Runtime entry | [`src/styles/global.css`](src/styles/global.css) | Imports themes, global utilities, playback/modal inset vars |
| Non-color scale | [`src/styles/themes/base.css`](src/styles/themes/base.css) | `--space-*` (plus optical sub-steps), `--text-*` / `--text-meta-*`, radii (`--radius-ui` 0.5rem, `--radius-card` 1rem at `:root`; shared `Checkbox` uses `--radius-xs` on its `1rem` box), z-index, control heights, transitions, sticky header measures |
| Semantic color | [`src/styles/themes/colors.css`](src/styles/themes/colors.css) | `--background`, `--foreground`, `--muted*`, `--border`, `--primary*`, `--link*`, `--destructive*`, `--success*`, `--ring`, nav item colors, shadows |
| Palette | `src/styles/themes/*.css` | Per-theme backgrounds, pills, gradients (`dim`, `sepia`, `ocean`, `wine`, `discogs`, …) |
| Derived surfaces | [`palette-derivations.css`](src/styles/themes/palette-derivations.css), [`surface-depth.css`](src/styles/themes/surface-depth.css), [`theming.css`](src/styles/global/theming.css) | Elevated cards, gradients, on-gradient muted text |
| Component sizing | `base.css` | Examples: `--button-height-*`, `--input-height`, `--touch-target-min`, `--badge-padding`, `--focus-ring-width` |
| Charts | Dashboard modules + theme tokens | Series colors documented in handbook [conventions → CSS](docs/handbook/conventions.md#css-and-styling) after chart-token extraction |

Spacing workflow: pick the nearest `--space-*` step; use sub-steps (`--space-0_5`, `--space-4_5`, …) or add a **semantic** token on the primitive (e.g. `--badge-padding`) when padding is optically tuned.

## Typography

| Role | Token / module | Use |
| ---- | -------------- | --- |
| Body & headings | `--font-family-body` / `--font-family-heading` (DM Sans) | Default UI copy |
| Metadata & numeric emphasis | `--font-family-meta` (JetBrains Mono), `--text-meta-*` | Table meta, badges, toast monospace, **form field labels** |
| Marketing display | [`typography.module.css`](src/styles/modules/typography.module.css) | Public hero/display (`displayHeading`, `lead`, …) |
| Section intros | [`marketing-labels.module.css`](src/styles/modules/marketing-labels.module.css) | `marketingSectionLabel` (public), `appsectionlabel` (logged-in heroes) |
| Form labels | [`field-label.module.css`](src/styles/modules/field-label.module.css) | Uppercase mono `.label` — allowed `composes` exception from feature CSS |
| Wordmark | `typography.siteWordmark` | Header small-caps only |

Do not add new uppercase tracked mono “eyebrows” on marketing or dashboard section intros; see [BRAND.md → Section labels](./BRAND.md#section-labels).

## Layout and motion

- **Gap over margin-top** — stack siblings with flex/grid `gap: var(--space-*)` ([dashboard-stack.module.css](src/styles/modules/dashboard-stack.module.css), primitive grids). Avoid `margin-top` between siblings (repo Stylelint/Cursor hooks).
- **Breakpoints** — mobile-first `(width >= 768px)` / `(width >= 1024px)`; shared constants in [`layoutMediaQueries.ts`](src/constants/layoutMediaQueries.ts).
- **Container queries** — prefer `container-type: inline-size` on layout roots when columns should respond to parent width (e.g. [`StatsGrid`](src/ui/StatsGrid/StatsGrid.module.css), releases main column).
- **Motion** — explicit properties only (`--transition-button` in `base.css`); respect `prefers-reduced-motion`; no `transition: all`.

## Component usage boundaries

### When to use `src/ui`

| Need | Primitive | Notes |
| ---- | --------- | ----- |
| Primary actions | [`Button`](src/ui/Button/Button.component.tsx) | Variants: primary, secondary, danger, ghost, success, outlinePrimary |
| Icon-only control | [`IconButton`](src/ui/IconButton/IconButton.component.tsx) / `IconButtonLink` | Consumer supplies surface chrome; hover wrapper is built-in |
| Bordered panel | [`Card`](src/ui/Card/Card.component.tsx) + **`cardClasses()`** | `elevated` panels, `interactive` hub tiles — see handbook |
| Inline status | [`Notice`](src/ui/Notice/Notice.component.tsx), [`Badge`](src/ui/Badge/Badge.component.tsx) | Tinted banners; syntax chip badge |
| Forms | [`TextField`](src/ui/TextField/TextField.component.tsx), [`Checkbox`](src/ui/Checkbox/Checkbox.component.tsx), [`Switch`](src/ui/Switch/Switch.component.tsx), [`Select`](src/ui/Select/Select.component.tsx), [`FormDialog`](src/ui/FormDialog/) | Filter chrome: [`filter-control.module.css`](src/ui/FilterControl/filter-control.module.css) |
| Overlays | [`AppDialog`](src/ui/AppDialog/), [`BottomDrawer`](src/ui/BottomDrawer/), [`InlinePopoverMenu`](src/ui/InlinePopoverMenu/), [`Tooltip`](src/ui/Tooltip/) | Base UI + shared modules |
| Empty / loading | [`EmptyState`](src/ui/EmptyState/), [`PageLoader`](src/ui/PageLoader/), [`Spinner`](src/ui/Spinner/) | |
| Focus | [`focus-ring.module.css`](src/ui/FocusRing/focus-ring.module.css) | Import in TSX; merge `focusring` on interactive nodes |

### When to stay in feature CSS

- **Release grid cards** — inset `--release-card-stroke` shells ([`ReleaseCard`](src/components/ReleaseCard/ReleaseCard.component.tsx)); not `Card`.
- **Dashboard bulk composes** — modules may still `composes` [`dashboard-card.module.css`](src/styles/modules/dashboard-card.module.css) (`.card` re-exports Card `elevated`).
- **Domain layout** — track rows, crate sections, mosaic grids, playback dock: local modules only for positioning and domain-specific slots.

### Class join pattern (`*Classes` helpers)

Apply primitive variants from TSX:

```tsx
import { cardClasses } from "src/ui/Card/cardClasses";

<Link className={cardClasses("interactive", styles.card)} … />
```

Same pattern: `badgeClasses`, `noticeClasses`, `iconButtonClasses`, `noticeActionButtonClass`, … — keeps feature CSS free of `composes` from `src/ui`.

## Integrating when you find a gap

1. **Search** [`components-catalog.md`](docs/handbook/components-catalog.md) and [`src/ui/`](src/ui/).
2. **Prefer extending** an existing primitive (new variant prop or token) over copying chrome into a feature module.
3. **Extract** to `src/ui/<Name>/` when the same chrome appears in two or more features and is not domain-specific.
4. **Document** new primitives in `components-catalog.md`; behavioral rules in [design-system.md](docs/handbook/design-system.md).
5. **Ship** with colocated `*.spec.tsx` / PO per [components-testing.md](docs/handbook/components-testing.md).

## Related docs

- **[BRAND.md](./BRAND.md)** — voice, color behavior, copy locks
- **[design.md](./design.md)** — short voice lock (legacy index; kept for agents that still cite it)
- **[docs/handbook/design-system.md](docs/handbook/design-system.md)** — handbook chapter
- **[docs/handbook/components.md](docs/handbook/components.md)** — day-to-day component hub
- **[docs/handbook/conventions.md](docs/handbook/conventions.md)** — CSS, typography, testing non-negotiables