---
name: FilterMyDisco.gs
description: Collection-native Discogs companion — warm utility with vinyl-collector personality
colors:
  background: "light-dark(#ffffff, #0a0a0c)"
  foreground: "light-dark(#171717, #fafafa)"
  muted-foreground: "light-dark(#475569, #a1a1aa)"
  primary: "var(--primary)"
  link: "var(--link)"
  border: "light-dark(#cbd5e0, #27272a)"
  card: "light-dark(#ffffff, color-mix(in srgb, var(--background) 88%, black 12%))"
typography:
  display:
    fontFamily: "var(--font-dm-sans), system-ui, sans-serif"
    fontSize: "clamp(2.75rem, 7vw + 1rem, 4.75rem)"
    fontWeight: "700"
    lineHeight: "1.05"
    letterSpacing: "var(--letter-spacing-display)"
  body:
    fontFamily: "var(--font-dm-sans), system-ui, sans-serif"
    fontSize: "var(--text-base)"
    fontWeight: "400"
    lineHeight: "1.7"
  label:
    fontFamily: "var(--font-jetbrains-mono), ui-monospace, monospace"
    fontSize: "var(--text-sm)"
    fontWeight: "500"
    letterSpacing: "0.06em"
rounded:
  ui: "0.375rem"
  card: "0.75rem"
  full: "9999px"
spacing:
  sm: "0.5rem"
  md: "1rem"
  lg: "1.5rem"
  xl: "2rem"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "var(--primary-foreground)"
    rounded: "{rounded.ui}"
    padding: "0.625rem 1rem"
  button-primary-hover:
    backgroundColor: "var(--primary-hover)"
    textColor: "var(--on-primary-hover)"
    rounded: "{rounded.ui}"
    padding: "0.625rem 1rem"
---

# Design System: FilterMyDisco.gs

## Overview

**Creative North Star: "The Shelf Companion"**

FilterMyDisco.gs looks and feels like a thoughtful tool built for people who live with physical media: readable density in the app, warmer marketing on the landing page, and cover art given room to breathe. The system is token-driven (`src/styles/themes/`), theme-switchable (`data-theme`), and mobile-first. Motion is intentional and respects `prefers-reduced-motion`.

**Key characteristics:**

- CSS custom properties for color, space, radius, and type; themes override `--primary` and derived surfaces.
- DM Sans for UI copy; JetBrains Mono for meta labels and data-accent text.
- Cards and release grids lean on `--radius-card`, subtle shadows, and square cover crops.
- Primary actions use filled `--primary` buttons; links use `--link` with visible `:focus-visible` rings.

## Colors

Palette follows `light-dark()` pairs in `colors.css` with per-theme `--primary` in `primary.css` and named palettes (dim, discogs, midnight, …).

### Primary

- **Theme primary** (`var(--primary)`): Sign-in CTA, key accents, filter chips, and progress — shifts per user theme choice.

### Neutral

- **Background / foreground**: Page shell and default text.
- **Muted foreground**: Secondary copy, stat labels, helper text — keep ≥4.5:1 on surfaces used for links.
- **Card / border**: Release cards, dialogs, footer stickers.

## Typography

**Display / body:** DM Sans (`--font-dm-sans`)  
**Meta / labels:** JetBrains Mono (`--font-mono`) via `--font-family-meta`

Shared roles live in `src/styles/modules/typography.module.css` (`displayHeading`, `sectionHeading`, `bodyText`, `lead`, …). Landing legibility uses `var(--text-sm)` minimum for meta paragraphs and footer stats; dense in-app surfaces may use smaller `--text-meta-*` tokens.

### Hierarchy

- **Display**: Hero on login (`displayHeading`).
- **Section heading**: Feature titles and page sections (`sectionHeading`, responsive `text-2xl` → `text-3xl`).
- **Body**: Feature descriptions and long copy (`bodyText`, 1.7 line-height).
- **Label**: Uppercase mono for stats and section labels when scan density matters.

## Layout

- Spacing scale `--space-1` … `--space-24` in `base.css`.
- Mobile-first breakpoints at `768px`, `1024px` in module CSS.
- Authenticated shell: sidebar (desktop) / drawers (mobile); landing is single-column → split hero at `1024px`.
- Max content widths ~36–42rem for marketing copy; collection grids use full workspace width.

## Elevation & Depth

Hybrid: tonal layering (`--muted`, `--card`) plus `--shadow-sm` / `--shadow-md` on cards, stickers, and modals. High-contrast theme reduces decorative shadows. Depth on release cards comes from border + hover stroke more than heavy drop shadow.

## Shapes

- **UI controls**: `--radius-ui` (6px).
- **Cards / dialogs**: `--radius-card` (12px); inner media often square (`1:1` covers).
- **Pills / avatars**: `--radius-full`.

## Components

- **Button** (`Button.module.css`): `primary`, `secondary`, `ghost`; sizes `sm` / `md` / `lg`; focus ring via `--ring`.
- **Release card**: Square cover, clipped radius, hover stroke promotion.
- **Login feature row**: Heading + body + screenshot; no eyebrow kickers.
- **Page footer fun**: Community stats sticker with mono values and readable labels.

## Do's and Don'ts

- **Do** use theme tokens and `typography` module classes for new marketing or app surfaces.
- **Do** honor `prefers-reduced-motion` for scroll reveals, view transitions, and player chrome.
- **Do** keep functional landing text at least `var(--text-sm)` (14px) for links and captions.
- **Don't** add tracked uppercase kickers above headings on the landing page.
- **Don't** hard-code hex colors in components when an existing token expresses the role.
- **Don't** commit Impeccable Live `live.js` injection markup in `layout.tsx` (dev inject only).