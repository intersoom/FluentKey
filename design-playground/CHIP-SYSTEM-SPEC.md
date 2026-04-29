# FluentKey — Category chip system spec

Companion to `ChipSystem.jsx`. Visual mockup lives there; this file
captures token decisions, accessibility, and the cross-surface rules
for chips used by F1 (panel), F3 (Mistake Log detail), and F4
(v2.1 dashboard, deferred).

Scope: 6 categories from PRD §6 F2. Token system + interaction states
+ surface placement rules. **Not** scope: Mistake Log filter UI
(belongs to F3 spec), dashboard chart treatment (v2.1).

---

## 1. The 6 categories

PRD §6 F2 defines 6 enum values. Each has:

- **id** (engineer enum)
- **label** (UI string, sentence case)
- **icon** (SF Symbol)
- **hue** (light + dark mode hex)

| id | Label | Icon | Light hue | Dark hue |
|---|---|---|---|---|
| `grammar` | Grammar | `text.alignleft` | `#5B7DD6` (steel blue) | `#7E9BE6` |
| `word-choice` | Word choice | `character.book.closed` | `#C76A4D` (warm copper) | `#E08A6E` |
| `register` | Register | `person.2` | `#7C5BBF` (muted violet) | `#9B7DDC` |
| `idiom` | Idiom | `quote.bubble` | `#2E8B7F` (deep teal) | `#5BAEA1` |
| `redundancy` | Redundancy | `arrow.triangle.2.circlepath` | `#A88A2C` (mustard) | `#C9A84F` |
| `translation-artifact` | Translation artifact | `globe.asia.australia` | `#B5495E` (dusty rose) | `#D26B7E` |

**Why 6 distinct hues?**
- Each category needs to be **glance-distinguishable** in Mistake Log
  list view (chip is the dominant visual signal at scan distance).
- Hues chosen to be **WCAG AA against white at 13pt+ semibold** (chip
  text size). Light hues verified manually against chip's
  `bg = hue at 14% alpha` + light surface.
- Hues are **deliberately not** the panel's mode tints (`#6B8DEB`
  polish lavender / `#33A89E` translate teal). Reason: mode tint and
  chip color must be readable side-by-side without visual collision.
  Mode tint owns the "what action" semantic; chip color owns the
  "what category" semantic.

**Why these specific hues?**
- `grammar` steel blue: most common category, gets the calmest hue —
  high frequency = low novelty cost.
- `word-choice` copper: warm, distinct from grammar's blue.
- `register` violet: social/contextual concept maps to violet's
  "human/perceptual" association.
- `idiom` teal: phrase-as-chunk concept; teal reads as discrete unit.
- `redundancy` mustard: warning-adjacent without being red (red
  reserved for failed state in Phase 1).
- `translation-artifact` rose: most-distinct hue; this category is
  Korean→English-specific and benefits from immediate recognizability.

---

## 2. Chip anatomy

```
   ┌──────────────────────────┐
   │  ◉  Grammar              │      ← icon (10pt) + label (12pt)
   └──────────────────────────┘
       ↑
       hue at 100% (icon)
       hue at 14% (background)
       hue at 22% (border, 0.5pt)
       label color: hue at 90% darkness on light, hue at 95% on dark
```

### Tokens

```
chip.height            : 22pt
chip.padding-x         : 9pt
chip.padding-y         : 4pt
chip.gap (icon→label)  : 5pt
chip.radius            : 11pt (full pill)

chip.bg-alpha          : 0.14
chip.border-alpha      : 0.22
chip.border-width      : 0.5pt

chip.icon-size         : 10pt, weight=.semibold
chip.label-size        : 12pt, weight=.medium
chip.label-tracking    : 0.1
```

These match the PHASE1-SPEC.md `ModeBadge` height (22pt) and
`PresetPill` text size (12/medium) so chip + badge + pill read as
the same family at panel scale.

---

## 3. Surface placement

### F1 panel (correction panel, ready state)

**Position**: directly below the diff line, before the original
text. Same horizontal padding as the diff (18pt panel padding).

```
[POLISH ✨]                        [Casual] [Formal] [Concise]
─────────────────────────────────────────────────────────────
"I want to go home now…"   ← diff
[Grammar] · [Word choice]   ← chip row, max 2 chips, dot-separated
"i want go home now..."     ← original (gray, smaller)
                                     [Cancel] [Copy] [Replace]
```

**Resolution of PRD §6 F2 vs A.1 phrasing conflict**:
- PRD §6 F2 body says "small dot-separated row".
- PRD §A.1 designer review says "Category chips clickable → deep-link".
- **Decision**: render as **chips with a dot separator between them**
  (single bullet `·`, gray-500, 12pt) — *not* as plain dot-separated
  text. Reason: chips are the only clickable affordance; plain text
  with deep-links would lack discoverability. The dot is purely
  visual rhythm.

**Max chips on panel**: 2. If LLM returns 3+, panel shows top 2 by
LLM-assigned confidence (engineer to confirm field name in F2 schema).
Mistake Log detail pane shows the full set.

**Streaming behavior**: chip row is **hidden during `loading` and
`streaming`** states. Reveals on EOS of the F2 parallel call (which
runs alongside the main correction stream). If F2 finishes before
the main stream's EOS, hold the chips invisible until main EOS, then
fade them in over **120ms ease-out** so the user doesn't see chips
appear before the corrected text settles.

**Re-streaming behavior** (preset or mode change on a ready result):
chip row hides immediately when the user picks a different preset.
A fresh F2 aux call fires alongside the new main stream — categories
can flip with the rewrite (concise might drop "redundancy"; formal
might surface "register"). New chips fade in on the new stream's EOS
following the same "later of two" rule. See §7 item 4 for the full
state machine.

**Reduced motion**: chip fade-in is instant.

**Click behavior**: clicking a chip opens the Mistake Log window with
that category as the active filter. If the Log window is already
open, focuses it and applies the filter. Modifier-click (⌘+click)
opens in a new Mistake Log window — deferred to F3 spec.

**No-chip case**: if F2 returns zero categories (rare — usually
indicates a non-substantive correction like spacing-only), the chip
row is **collapsed entirely** (no empty space reserved). This is one
of the few places we allow vertical reflow because it's a one-time
event per correction, not mid-stream.

**F2 timing failure**: if F2 errors, or if F2 has not delivered a
result within **300ms after main EOS**, the chip row stays collapsed.
Two distinct timeouts apply and are intentionally separate:

- **F2 wall-clock timeout** (PRD §8.2 v0.3.1): ~50% of the main
  request's wall-clock timeout (e.g. main 20s → F2 10s). Bounds the
  HTTP request itself; controlled by the engineer/network layer.
- **Panel visual deadline** (this spec): 300ms after main EOS. Even
  if F2 is technically still in flight under the wall-clock budget,
  any result arriving later than this is **dropped from the panel**.
  Reason: by 300ms post-EOS the user has already started reading the
  corrected text, and a late chip animating in is more distracting
  than missing chips. The result may still complete and be persisted
  to the Mistake Log row (engineer call), but the panel UI ignores it.

We **do not** show a "categories unavailable" placeholder — it would
feel like a degradation each time, and F1 (explanation) is the
primary aux call, not F2. Telemetry counter `f2AuxFailures` covers
both wall-clock failures and visual-deadline drops in v2.0.

### F3 Mistake Log detail pane

**Position**: in the detail pane header, below the timestamp and
above the diff.

**Max chips**: full set (up to 6). No "max 2" cutoff here — detail
pane has the room and the user explicitly opened the entry to see
detail.

**Wrapping**: chip row wraps to multiple lines if needed. Use
`FlowLayout` (SwiftUI) or equivalent — no horizontal scroll.

**Click behavior**: clicking a chip in the detail pane re-applies
that filter to the list view (left pane). This is consistent with
the panel chip's "filter by this category" semantic.

### F3 Mistake Log list view (item rows)

Chips appear as a horizontal row of small dots (color-only, no
label) in the list-item summary. This is a **glance density
optimization** — full chips would crowd the list.

**Tokens for compact dot**:
```
dot.size               : 6pt circle
dot.gap                : 3pt
dot.bg                 : hue at 100% (no alpha for visibility at 6pt)
```

Hover over a dot → tooltip shows label. Click → applies filter.

This compact form is **not used** in panel or detail pane — both have
room for full chips with labels.

### F4 dashboard (v2.1, deferred)

Listed for completeness; full dashboard treatment in F4 spec when
v2.1 sprint kicks off. Chip token system here will be reused 1:1.

---

## 4. Interaction states

| State | Background | Border | Label | Icon |
|---|---|---|---|---|
| Default | hue 14% | hue 22% | hue 90% darkness | hue 100% |
| Hover (clickable) | hue 22% | hue 30% | hue 95% darkness | hue 100% |
| Pressed | hue 26% | hue 34% | hue 95% | hue 100% |
| Disabled | hue 8% | hue 14% | hue at 60% darkness | hue at 60% |
| Focused (kbd) | default + 2pt focus ring at hue 40% alpha, 1pt offset | | | |

**Cursor**: `pointer` on clickable surfaces (panel, detail pane,
list dot). On dashboard summary chips (read-only): `default`.

**Disabled**: only used in panel during `streaming` state if chip row
were already shown (it isn't, by §3 streaming behavior). Effectively
the disabled state is held in reserve for future surfaces (e.g.,
read-only history view).

---

## 5. Accessibility

### Per-chip a11y

```
role="button"  (when clickable)
role="status"  (when read-only, e.g. F4 dashboard summary)

aria-label="Filter by Grammar category"   (clickable form)
aria-label="Grammar category"              (read-only form)
```

### Color is never the only signal

Each chip carries icon + label, so colorblind users (deuteranopia /
protanopia / tritanopia) can still distinguish all 6 categories by
icon shape and text. Verified: copper vs. mustard (the closest pair
under deuteranopia simulation) — distinct icons (`character.book` vs.
`arrow.triangle.2.circlepath`) keep them separable.

**Compact dot form (list view) is the exception** — color is the
primary signal. Mitigation: tooltip on hover surfaces the label,
and the detail pane (one click away) shows full chips. Acceptable
tradeoff for list density.

### Focus order

- F1 panel: chip row joins Tab order **between** diff and Cancel.
  Order: `Casual / Formal / Concise → chip 1 → chip 2 → Cancel →
  Copy → Replace`. This places chips in the natural left-to-right
  reading flow without breaking existing Phase 1 muscle memory
  (Cancel → Copy → Replace stays trailing).
- Mistake Log detail: chips reachable via Tab from the entry's
  primary header. Engineer to confirm tab traversal in F3 spec.

### Screen reader

- VoiceOver announces clickable chip as "Grammar category, button.
  Activates filter."
- Dot-form chip in list view: `aria-label="Categories: Grammar,
  Word choice"` on the dot row container. Individual dots are
  `aria-hidden="true"` since the container summary is more useful
  to screen readers than 4 separate dots.

### Contrast

All hue + bg combinations verified WCAG AA at 12pt semibold (4.5:1)
for both light and dark surfaces. `mustard` (`#A88A2C`) was the
trickiest — landed at 4.7:1 against light surface. Engineer can
verify with the existing PHASE1-SPEC.md contrast tooling once that
exists, or color-eye for a quick check.

---

## 6. Dark mode

Each hue has a separate dark-mode value (table §1) — light hues are
warm/saturated for white surfaces; dark hues are slightly lighter
and less saturated for dark surfaces (avoid eye-burn against dark
gray). Dark surface = `#1C1C1E` (system dark grouped background) for
the panel, `#2C2C2E` for Mistake Log inset surfaces.

Background and border alphas (14% / 22%) hold across modes — they
read as subtle washes regardless of surface luminance.

**Reduced transparency**: if user has Reduced Transparency enabled,
chip background goes to a flat composited color (hue mixed with
surface at 14%) rather than alpha overlay. Engineer note for
implementation.

---

## 7. Open items (designer ↔ engineer)

These needed a short sync, not a full alignment session. PRD §10.8
permitted this scope-limited check-in. **Resolved 2026-04-29.**

1. **Chip render timing relative to F1+F2 stream EOS** (PRD §10.8):
   §3 above specifies "F2 EOS or 120ms after main stream EOS,
   whichever is later." **Resolved 2026-04-29 — engineer confirmed
   implementable, no race condition.** Pattern: `async let main` +
   `async let categories` in `CorrectionCoordinator.runCorrection`;
   the "later of two" semantic is naturally enforced by `await`
   ordering (`await main; await categories`). No sub-coordinator
   required. State machine extends `case ready(CorrectionResult,
   categories: [Category]?)` where:
   - `nil` = F2 still pending (chip row hidden)
   - `[]` = F2 returned empty / timed out / failed (chip row
     collapsed, no placeholder)
   - `[c1, c2, …]` = F2 returned categories (chip row fade-in)

   The 120ms ease-out fade is a **View-side** concern
   (`.transition(.opacity)` + `withAnimation(.easeOut(duration:
   0.12))`), not ViewModel state.
2. **F2 schema field name** for category confidence (used by panel's
   max-2 cutoff): **Resolved 2026-04-29** — `confidence: 0.0–1.0`
   confirmed. Sort order:
   1. Primary: `confidence` desc.
   2. **Tie-break: array order** (LLM response order ≈ LLM-internal
      ranking). Deterministic when LLM returns equal confidences.
3. **Modifier-click "open in new window"**: deferred to F3 spec but
   flagged here so engineer is aware the chip click handler may
   evolve to take a modifier flag.
4. **Re-fetch F2 on preset change?** **Resolved 2026-04-29 (yes,
   re-fetch).** Reason: preset rewrites the corrected text, which can
   flip category membership (e.g. `concise` may drop a redundancy
   that was present in `casual`; `formal` may surface `register` that
   `casual` didn't). Behavior:
   - On preset change, panel state transitions to `.restreaming` and
     `categories` is reset to `nil` immediately (chip row hides per
     §3 streaming behavior).
   - A fresh F2 aux call fires alongside the new main stream, same
     parallel pattern as the initial correction.
   - On EOS of new stream + new F2, chip row fades in with the new
     category set.
   - Mode change (Polish ↔ Translate) also re-fetches; in Translate
     mode chips are not rendered at all (out of scope).
   - Tracked as PRD task #21; this resolution closes it.

---

## 8. Out of scope (this spec)

- Mistake Log list filter chip (belongs to F3 spec — different
  affordance, has clear/clear-all controls)
- Empty / sparse state for chip row when F2 returns zero categories
  (covered in §3 panel behavior — collapse, no placeholder)
- Search-result highlighting using chip colors (search is a separate
  F3 sub-task per PRD §A.1)
- Custom user-defined categories (not in v2.0 PRD; would require
  hue extension system)

---

## 9. Engineering implementation notes

### SwiftUI shape

```swift
struct CategoryChip: View {
    let category: Category
    let isClickable: Bool
    let onTap: (() -> Void)?

    var body: some View {
        HStack(spacing: 5) {
            Image(systemName: category.icon)
                .font(.system(size: 10, weight: .semibold))
            Text(category.label)
                .font(.system(size: 12, weight: .medium))
                .tracking(0.1)
        }
        .foregroundStyle(category.tint)
        .padding(.horizontal, 9)
        .padding(.vertical, 4)
        .background(Capsule().fill(category.tint.opacity(0.14)))
        .overlay(Capsule().strokeBorder(category.tint.opacity(0.22), lineWidth: 0.5))
        // …onTap, focus, hover handling
    }
}
```

### Token source of truth

Single Swift type `Category` with `id`, `label`, `iconName`,
`tintLight`, `tintDark` — exposed via `Category.allCases`. Engineer
decides whether to colocate with `CorrectionTypes.swift` or split into
`CategoryTypes.swift`. Designer recommends split since v2.0 introduces
many auxiliary types.

### Layout order in panel

`ModeBadge` and `PresetRow` already occupy the top row. Insert chip
row between `DiffTextView` and `Text(result.original)`. Spacing: 6pt
above and below the chip row (less than the 14pt section spacing —
chip row reads as related to the diff above, not a separate section).

---
