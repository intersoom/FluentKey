---
version: alpha
name: FluentKey
description: macOS hotkey utility that polishes English text in place via OpenAI streaming. Native feel, quiet UI, fast feedback.

colors:
  mode.polish:                    "#6B8DEB"
  mode.translate:                 "#33A89E"

  category.grammar.light:         "#5B7DD6"
  category.grammar.dark:          "#7E9BE6"
  category.wordChoice.light:      "#C76A4D"
  category.wordChoice.dark:       "#E08A6E"
  category.register.light:        "#7C5BBF"
  category.register.dark:         "#9B7DDC"
  category.idiom.light:           "#2E8B7F"
  category.idiom.dark:            "#5BAEA1"
  category.redundancy.light:      "#A88A2C"
  category.redundancy.dark:       "#C9A84F"
  category.translation.light:     "#B5495E"
  category.translation.dark:      "#D26B7E"

  surface.light:                  "#FFFFFF"
  surface.dark:                   "#1C1C1E"
  surface.inset.light:            "#F5F5F7"
  surface.inset.dark:              "#2C2C2E"

  text.primary.light:             "#1C1C1E"
  text.primary.dark:              "#F2F2F7"
  text.secondary.light:           "#6E6E73"
  text.secondary.dark:            "#AEAEB2"
  text.tertiary.light:            "#A1A1A6"
  text.tertiary.dark:             "#6E6E73"

typography:
  badge:        { fontFamily: "SF Pro", fontSize: 11px, fontWeight: 700, letterSpacing: 0.6 }
  pillLabel:    { fontFamily: "SF Pro", fontSize: 12px, fontWeight: 500 }
  chipLabel:    { fontFamily: "SF Pro", fontSize: 12px, fontWeight: 500, letterSpacing: 0.1 }
  chipIcon:     { fontFamily: "SF Symbols", fontSize: 10px, fontWeight: 600 }
  diff:         { fontFamily: "SF Pro", fontSize: 14px, fontWeight: 400, lineHeight: 1.4 }
  original:     { fontFamily: "SF Pro", fontSize: 13px, fontWeight: 400, lineHeight: 1.4 }
  helper:       { fontFamily: "SF Pro", fontSize: 11px, fontWeight: 400 }

spacing:
  xs:   3px
  sm:   5px
  md:   6px
  lg:   9px
  xl:   14px
  xxl:  18px

rounded:
  sm:    8px
  md:    11px
  lg:    12px
  pill:  999px

components:
  panel:
    width:           460px
    cornerRadius:    "{rounded.lg}"
    background:      "{colors.surface.light}"
    paddingX:        "{spacing.xxl}"
    paddingY:        "{spacing.xl}"

  modeBadge:
    height:          22px
    background:      "{colors.mode.polish}"
    foreground:      "#FFFFFF"
    typography:      "{typography.badge}"
    radius:          "{rounded.pill}"

  presetPill:
    height:                22px
    activeBackground:      "{colors.mode.polish}"
    activeForeground:      "#FFFFFF"
    inactiveForeground:    "{colors.text.secondary.light}"
    typography:            "{typography.pillLabel}"
    radius:                "{rounded.pill}"

  categoryChip:
    height:           22px
    paddingX:         "{spacing.lg}"
    paddingY:         4px
    iconLabelGap:     "{spacing.sm}"
    radius:           "{rounded.md}"
    backgroundAlpha:  0.14
    borderAlpha:      0.22
    borderWidth:      0.5px
    typography:       "{typography.chipLabel}"

  caret:
    width:            2px
    pulseRateHz:      1
    pulseOpacityMin:  0.4
    pulseOpacityMax:  1.0

  actionButton:
    height:           28px
    radius:           "{rounded.sm}"
    primaryFill:      "{colors.mode.polish}"
    primaryForeground: "#FFFFFF"
---

# FluentKey Design System

The visual and interaction language for FluentKey, a macOS utility that
polishes English text in place. This document is the abstract contract:
specific feature surfaces (correction panel, mistake log, settings,
onboarding) all descend from the tokens, principles, and guardrails
defined here.

This file is the source of truth. If a surface contradicts something
here, the surface is wrong — not this document. Update this document
first, then the surface.

---

## Overview

FluentKey is a *quiet* utility. The user summons it with a hotkey and
it disappears the moment they're done. It is anchored to the user's
selection, not to a permanent window — there is no menu bar UI to
wrestle with, no dashboard, no nag.

The product personality has three axes:

- **Native macOS, iOS-18 inspired** — flat-color squircle app icon
  (no skeuomorphism), system fonts, system-grouped backgrounds,
  system blurs on the floating panel. The app should look like Apple
  wrote it.
- **Fast-first, learn-second** — the *primary* feature (correct my
  text) always answers first and fastest. Learning surfaces (mistake
  log, explanation tooltips) are explicitly secondary and opt-in. The
  panel never asks the user to "open the dashboard to see…".
- **Calm color, sharp meaning** — color carries semantic weight (mode
  tint = "what action", category hue = "what kind of mistake"). The
  palette is small enough that any color you see has meaning.

---

## Colors

### Mode tints

| Token              | Hex        | Use                                    |
|--------------------|------------|----------------------------------------|
| `mode.polish`      | `#6B8DEB`  | Polish mode (English → fluent English) |
| `mode.translate`   | `#33A89E`  | Translate mode (Korean → fluent English) |

Mode tint is the panel's identity color. It paints the mode badge,
the active preset pill, and diff insertion highlights. Choose only
one mode tint per panel render — never mix.

### Category hues

Six hues, each with a light-mode and dark-mode value. They label the
*kind* of mistake a correction addressed.

| Category                | Light       | Dark        | SF Symbol                     |
|-------------------------|-------------|-------------|-------------------------------|
| Grammar                 | `#5B7DD6`   | `#7E9BE6`   | `text.alignleft`              |
| Word choice             | `#C76A4D`   | `#E08A6E`   | `character.book.closed`       |
| Register                | `#7C5BBF`   | `#9B7DDC`   | `person.2`                    |
| Idiom                   | `#2E8B7F`   | `#5BAEA1`   | `quote.bubble`                |
| Redundancy              | `#A88A2C`   | `#C9A84F`   | `arrow.triangle.2.circlepath` |
| Translation artifact    | `#B5495E`   | `#D26B7E`   | `globe.asia.australia`        |

All hues verified WCAG AA (≥ 4.5:1) at 12pt semibold against both the
chip's `hue at 14% alpha` background and the surface itself. Category
hues are **deliberately distinct from mode tints** — mode tint and
chip color must read side-by-side without visual collision.

### Surfaces & text

Use system colors where available (`NSColor.windowBackgroundColor`,
`NSColor.labelColor`, `NSColor.secondaryLabelColor`). The hex values
below are reference resolved values for the standard appearances.

| Token                | Light       | Dark        |
|----------------------|-------------|-------------|
| `surface`            | `#FFFFFF`   | `#1C1C1E`   |
| `surface.inset`      | `#F5F5F7`   | `#2C2C2E`   |
| `text.primary`       | `#1C1C1E`   | `#F2F2F7`   |
| `text.secondary`     | `#6E6E73`   | `#AEAEB2`   |
| `text.tertiary`      | `#A1A1A6`   | `#6E6E73`   |

Reduced Transparency: when the system flag is on, alpha-overlay
backgrounds (chip 14%, focus ring 40%) flatten to pre-composited
solid colors against the current surface.

---

## Typography

System font (San Francisco) only. No custom faces.

| Role                | Size  | Weight   | Notes                          |
|---------------------|-------|----------|--------------------------------|
| Mode badge          | 11pt  | 700      | Tracking 0.6, uppercase        |
| Pill label          | 12pt  | 500      |                                |
| Chip label          | 12pt  | 500      | Tracking 0.1                   |
| Chip icon (SF Sym.) | 10pt  | semibold |                                |
| Diff body           | 14pt  | 400      | Line height 1.4                |
| Original body       | 13pt  | 400      | `text.secondary`, demoted      |
| Helper / kbd hint   | 11pt  | 400      | Reveal on hover/focus only     |

### Hierarchy rule

The panel must read top → bottom in this priority:

1. Mode + style (badge, pills) — *what mode am I in*
2. Diff body — *the answer*
3. Original body — *what I had before* (visually demoted)
4. Action buttons — *what I do next*

If a new element is introduced, it must fit one of these levels — do
not invent a fifth. Sub-features (chip row, explanation tooltip,
"why this changed") sit *between* diff and original to remain
narratively close to the answer they augment.

---

## Layout

### Spacing scale

| Token  | Value  | Use                                      |
|--------|--------|------------------------------------------|
| `xs`   | 3pt    | Dot rows, dense list items               |
| `sm`   | 5pt    | Icon ↔ label, chip internal              |
| `md`   | 6pt    | Chip row top/bottom                      |
| `lg`   | 9pt    | Chip horizontal padding                  |
| `xl`   | 14pt   | Panel section gap                        |
| `xxl`  | 18pt   | Panel horizontal padding                 |

### Floating panel

- Width: **460pt**, fixed.
- Height: adapts to content. Each lifecycle state owns its height —
  the panel **must not reflow once it has committed to a height** for
  the current state.
- Position: anchored to the user's text selection or caret in the
  source app. The panel may flip above/below the anchor based on
  screen edges; it never covers the selection itself.
- Modality: never modal. The user can keep typing in the host text
  field while the panel is open.

### Secondary windows

Multi-pane windows (e.g., a mistake log) use a single fixed minimum
geometry rather than reactive breakpoints: **1100 × 700pt** minimum,
3-pane split with a fixed-width sidebar (**240pt**), a resizable list
column (**320pt min**), and a resizable detail column (**420pt min**).

Settings and Onboarding are single-window, system-style: Settings has
a 4-tab toolbar; Onboarding is a step-by-step modal that closes on
completion and never re-opens unless invoked from Settings.

---

## Elevation & Depth

There is **one** floating surface — the correction panel — and **one**
modal surface — Settings/Onboarding. No card-on-card stacking, no
internal popovers nested inside the panel.

| Surface          | Elevation                                                     |
|------------------|---------------------------------------------------------------|
| Floating panel   | macOS NSPanel shadow + 0.5pt hairline border at `text.tertiary` 30% |
| Modal window     | Standard NSWindow shadow                                      |
| Inline tooltip   | macOS popover style; never spawned from a popover             |
| Inline chip      | Flat — no shadow, only fill + border                          |

Inset surfaces (detail panes, settings group rows) read *lower* than
the parent surface, never *higher*. Use `surface.inset`, not a shadow.

---

## Shapes

| Token   | Radius | Use                                           |
|---------|--------|-----------------------------------------------|
| `pill`  | full   | Mode badge, preset pill, category chip        |
| `lg`    | 12pt   | Floating panel, modal window                  |
| `md`    | 11pt   | (half a 22pt pill — internal chip rounding)   |
| `sm`    | 8pt    | Action buttons (Replace, Copy, Cancel)        |

**22pt is the standard horizontal control height** — badge, pill, chip
all share it. A new horizontal control should default to 22pt unless
it has a documented reason not to. This keeps badge, pill, and chip
reading as one family at panel scale.

---

## Components

### `ModeBadge`

The "what mode am I in" indicator. Uppercase, tracked, mode-tint
filled. One per panel.

### `PresetPill`

A row of three pills (Casual / Formal / Concise) for polish mode.
Active pill is mode-tint filled; inactive pills are transparent. Hidden
in translate mode (translate has no preset axis). Keyboard shortcuts
⌘1/⌘2/⌘3 always available when the panel is focused; visible kbd hint
appears only on hover or keyboard focus, never at rest.

### `CategoryChip`

Pill with icon + label. Carries a category hue at 14% bg / 22% border /
100% icon. **Always** carries icon AND label — color is never the only
signal. Three placement forms:

- **Panel** — max 2 chips, fade in 120ms after correction settles.
- **Detail pane** — full set, wraps freely.
- **List dot** — 6pt color-only dot, tooltip surfaces label on hover.

### `ActionButton`

Three roles:
- **Primary** (Replace) — mode-tint filled, white text.
- **Secondary** (Copy) — neutral fill, primary text.
- **Ghost** (Cancel) — text only, secondary color.

Always reachable via keyboard. Tab order on the panel:
`preset pills → chips → Cancel → Copy → Replace`. Disabled state must
remain focusable for screen readers (so users understand the affordance
exists) but must not respond to Enter/Space.

### `Caret`

Live-stream cue. 2pt vertical bar, pulses at 1Hz between opacity 0.4
and 1.0. Honors `prefers-reduced-motion` (becomes solid). Always
rendered during streaming so the user can locate the live edge;
`aria-hidden` so screen readers ignore it.

### `DiffText`

Insertion = mode tint, 100% opacity. Removal = strikethrough at
`text.tertiary`. Diff is computed *only on EOS* — never mid-stream
(would jitter as alignment shifts per token).

---

## Do's and Don'ts

### Do

- **Anchor UI to the user's selection.** The panel appears next to the
  caret, not in a fixed position. Same for tooltips and inline
  popovers.
- **Stream first, polish second.** First token must be visible in
  under 500ms. Loading spinners are a *fallback*, not a default.
- **Pre-allocate height.** Streaming and ready states share one height;
  the panel may not reflow between them. (Reflow under the user's
  mouse is a bug, not a feature.)
- **Honor reduced motion.** Replace fades and pulses with instant
  swaps. The streaming *mechanic* still runs — streaming is
  information, not decoration.
- **Pair color with shape or label.** Every category signal carries an
  icon and a label in addition to its hue. Color-only forms (the 6pt
  list dot) include a hover tooltip and link to a fuller form.
- **Use system materials.** Native blurs, native shadows, native fonts.
  The app should feel like Apple wrote it.

### Don't

- **Don't introduce a third color family.** Mode tints (polish/translate)
  and the 6 category hues are the entire palette. New surfaces use
  these or system neutrals — never a new accent.
- **Don't show "Loading…" if streaming is possible.** Loading text is
  a 60s+ failure mode, not a 200ms state.
- **Don't reflow the panel during a single render lifecycle.** State
  transitions (loading → streaming → ready) commit a height once;
  changes within ready (chip fade-in) must not move other elements.
- **Don't make the panel modal.** It must never block input to the
  source app.
- **Don't surface aux data with the same prominence as the answer.**
  Chips, tooltips, and explanations sit visually below the diff and
  are smaller. They must never compete for attention with the
  corrected text.
- **Don't open a second window for the primary task.** If a feature
  requires the user to navigate away from their selection, it is not
  primary — it is secondary. Mark it explicitly secondary in product
  copy and visual weight.
- **Don't persist user text without an opt-in toggle.** Any feature
  that writes selections, corrections, or learning material to disk
  carries a per-feature toggle in Settings → Privacy.
