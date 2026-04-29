# F1 — Inline Explanation Tooltip (sealed design spec)

**Owner**: designer · **Status**: sealed v1 · **Date**: 2026-04-29
**Scope**: F1 (PRD §6 F1) — per-token "why was this changed?" tooltip
on the correction panel, lazy-fetched on click. Companion JSX mock at
`design-playground/F1ExplanationTooltip.jsx`.

This spec inherits and extends:
- `PHASE1-SPEC.md` (panel size 460pt, lifecycle states, a11y tokens).
- `CHIP-SYSTEM-SPEC.md` (chip row position, F2 timing, tab order).
- PRD `§6 F1` (lazy fetch model, click toggle, response shape).
- PRD `§A.1` (designer review — click/focus only, no hover).

---

## 1. Goal

Let the user ask "why was this token changed?" without leaving the
panel and without paying the latency cost on every correction. The
tooltip is **opt-in per token, lazy on first open, cached forever
after**.

The tooltip is a **read-only learning surface** — it never proposes an
alternative correction or lets the user reject the change from inside
the tooltip. Replace / Cancel decisions stay on the main panel
button row.

---

## 2. Where it lives

```
┌───────────────────────────────────────────────────────────┐
│ [POLISH ✨]                  [Casual] [Formal] [Concise] │ ← preset row
│ ─────────────────────────────────────────────────────── │
│ I want to ⓘ go home now. ─────────────────────── diff   │
│ ╭─────────────────────────────────────────────╮          │ ← tooltip
│ │ added "to" — verb "want" takes a            │          │   slot
│ │ to-infinitive.                              │          │   (below
│ │ • grammar                            [Got it]│         │    diff)
│ ╰─────────────────────────────────────────────╯          │
│ [Grammar] · [Word choice]            ← chip row          │
│ "i want go home now"                 ← original (gray)   │
│                              [Cancel] [Copy] [Replace]   │
└───────────────────────────────────────────────────────────┘
```

- **Panel width stays 460pt.** Tooltip wraps inside the existing
  content rail, never widens the panel (PRD §A.1 lock).
- **Vertical slot**: the tooltip takes a dedicated row that pushes
  everything below it down — chip row, original-text echo, button row
  all reflow. Reflow is allowed because tooltip open is an **explicit
  user action**, not a stream event.
- **Position relative to chip row**: tooltip sits **above** the chip
  row, **immediately below the diff line**. Reason: the tooltip
  references a specific token in the diff; placing it adjacent
  preserves spatial attribution. Chip row stays parked to the panel's
  category surface.

### Streaming / loading interaction

- Tooltip markers (the small `ⓘ` dots) are **hidden during `loading`
  and `streaming`** states — same gating as the chip row.
- Markers reveal only after the main correction reaches EOS **and**
  diff tokenization is computed (i.e. once `DiffText` renders).
- Reduced motion: marker reveal is instant; otherwise a 100ms
  ease-out fade matches the chip row reveal cadence.

---

## 3. Marker (`ⓘ`)

The marker is the **only entry point** to the tooltip. Hover and
keyboard-focus reveal it; click/Enter opens the tooltip.

### Marker vs F2 chip — discrimination (PRD §10.8 item #2)

The panel has **two clickable category-aware affordances** that look
related but are deliberately distinct:

| | F1 marker | F2 chip |
|---|---|---|
| Where | inline, attached to a single diff token | dedicated chip row below diff |
| Glyph | small `info.circle`, no label, mode-tint accent | pill with dot + category label, category-tint |
| Scope | **per-token** explanation (why this one change?) | **whole-correction** classification (what kinds of mistakes did this correction touch?) |
| On click | opens inline tooltip below diff line | opens **Mistake Log window** filtered by category |
| Open count | up to one tooltip at a time | non-mutually-exclusive — clicking is a navigation, not a toggle |
| Lazy? | yes (lazy LLM call on first open) | no (F2 result already on the panel) |
| Cache key | `(correctionId, token, mode, style)` | not cached — always reflects latest correction |

**Why this matters for the user**: a single correction can have e.g.
3 markers (3 non-trivial diff tokens) and 2 chips (the correction's
top 2 categories). The two surfaces don't overlap by design — markers
explain *micro-decisions*, chips classify the *macro-correction*. The
F1 reason copy may name a category internally (its own `category`
field) and that category often matches one of the chips, but they
**come from different LLM calls** (F1 lazy per-token vs. F2 parallel
per-correction) and may diverge.

**Visual discrimination**: marker is monochrome `gray-400 → tint`,
~11pt glyph attached inline to text; chip is a colored pill in its
own row. They never share a row, so a click target is unambiguous.

### When does a token get a marker?

Only **non-trivial diffs** get a marker. The LLM (F1 lazy call) does
not decide marker placement — that's done at panel-render time using
diff structure rules so we don't pay an LLM call just to know "is
this worth explaining?".

**Marker rules** (client-side):

| Diff kind | Marker? | Notes |
|---|---|---|
| `inserted` (≥ 2 chars) | yes | the typical "added word" case |
| `removed` paired with adjacent `inserted` | one marker, attached to the `inserted` half | shown on the replacement, not the deletion |
| `inserted` (1 char, e.g. `,` `.`) | no | punctuation-only edits aren't worth a tooltip |
| `removed` standalone (no nearby insert) | yes | drops worth explaining (e.g. removed "really") |
| `equal` | no | unchanged text never gets a marker |
| pure spacing/casing diffs | no | trivial; not worth the round-trip |

If the panel ends up with **zero markers**, the tooltip surface
collapses entirely (no empty row, no "no explanations" placeholder).

### Marker visual

```
diff token        marker
─────────────     ────────
"to" (inserted) → "to" ⓘ
"head" (insert) → "head" ⓘ
"discuss" (rem) → ⓘ "discuss"  ← when standalone removed
```

- Glyph: SF Symbol `info.circle` (filled) at **11pt**, baseline
  aligned with the diff text's x-height.
- Spacing: 3pt gap from the token edge.
- Color (light): `gray-400` resting → `mode tint` on hover/focus.
- Color (dark): `gray-500` resting → `mode tint` on hover/focus.
- Cursor: pointer.
- Hit target: 18×18pt minimum (whitespace-padded around the 11pt glyph
  to meet macOS minimum click affordance).

### Marker states

| State | Visual |
|---|---|
| `idle` | `gray-400` (light) / `gray-500` (dark), 0.85 opacity |
| `hover` | mode-tint color, 1.0 opacity, pointer cursor |
| `focused` (kbd) | mode-tint color + 2pt focus ring (`outline-blue-500`) |
| `open` | mode-tint color + filled solid (no ring); marker switches to `info.circle.fill` glyph |
| `disabled` (during stream) | hidden — marker is not in DOM until `ready` |

---

## 4. Tooltip body

### Structure

```
╭──────────────────────────────────────────────╮
│ added "to" — verb "want" takes a            │ ← reason copy
│ to-infinitive.                              │
│ • grammar                          [Got it]  │ ← category chip + dismiss
╰──────────────────────────────────────────────╯
```

### Anatomy

- **Container**: rounded-12pt rectangle, 1pt border `gray-200/40`
  (light) / `white/8%` (dark), background `white/90%` blur (light) or
  `gray-900/90%` blur (dark). Backdrop-blur 18 to match the panel
  itself (PHASE1-SPEC.md token).
- **Padding**: 14pt all sides.
- **Width**: fills the content rail (`panel width - 36pt` = ~424pt
  inner). No max-width inside the rail.
- **Drop shadow**: none. Tooltip is inside the panel; it should not
  appear to float above it.
- **Pointer / arrow**: a 10pt-wide arrow on the **top edge**, pointing
  up to the marker that opened it. X-position computed at render time
  to align with the marker's center; falls back to centered if the
  marker would push the arrow within 12pt of the tooltip edge.

### Reason copy (line 1)

- Source: `reason` field of the F1 LLM response.
- Style: 13pt regular, `gray-800` (light) / `gray-200` (dark),
  line-height 1.45.
- Length budget: ~110 chars; LLM prompt enforces 1 sentence. If over,
  truncate with ellipsis at 130 chars (defensive — should never fire).
- The token being explained is rendered in the reason copy with
  **double-quotes only** (no special highlight) — the marker already
  attributes it.

### Category chip (line 2, left)

- One chip from the chip system (`design-playground/CHIP-SYSTEM-SPEC.md`)
  using the `category` value returned by F1.
- Variant: **dot + label** (the row variant from chip system §3.3),
  not the full pill — keeps the tooltip dense.
- The category surfaced here is **scoped to this token's reason**, not
  the panel's overall F2 chips. The two are independent: panel F2 chips
  describe the **whole correction**; this F1 chip describes **why this
  one token changed**. They will often overlap but can diverge.

### Dismiss button (line 2, right)

- Text: "Got it" — no icon.
- Style: 11pt medium, `gray-500` (light) / `gray-400` (dark),
  underline on hover.
- Action: closes the tooltip (same as clicking marker again).
- **Why a button at all**: keyboard users need a discoverable focus
  target after reading. ESC also closes; clicking outside closes.

---

## 5. Interaction model

### Open

| Trigger | Result |
|---|---|
| Click marker | Open tooltip; set marker state to `open` |
| Tab to marker, press Enter or Space | Same as click |
| (no hover-to-open — explicit lock from PRD §A.1) |  |

When opened, the panel performs a **focus push**: focus moves into
the tooltip body (specifically, to the dismiss button). When closed,
focus returns to the marker that opened it.

### Single-open invariant

**Only one tooltip open at a time.** Opening a second marker
auto-closes the first. Reason: panel is 460pt; two stacked tooltips
would push the button row off-screen on shorter content and feel
cluttered. The user pattern here is "scan, ask one question, scan
next" — not "open all explanations at once."

### Close

| Trigger | Result |
|---|---|
| Click the same marker again | Close, focus marker |
| Click "Got it" button | Close, focus marker |
| Press ESC inside tooltip | Close, focus marker |
| Click another marker | Close current, open clicked one (focus moves) |
| Click outside the tooltip body but inside panel | Close (no marker re-focus; preserves the user's flow) |
| Press ⌘W / panel dismiss / ESC outside tooltip | Standard panel close — tooltip closes with it |
| Replace / Cancel pressed | Panel closes; tooltip closes with it |
| User picks a different preset (re-stream) | Tooltip closes; markers re-hide until new stream EOS |
| User picks a different mode (Polish↔Translate) | Tooltip closes; markers re-evaluate against new diff |

### Preset / mode change behavior

This is the trickiest case. When the user re-runs the correction with
a different preset or mode mid-tooltip:

1. Tooltip dismisses **immediately** when re-stream begins (before
   first delta arrives). Same instant timing as the chip row hiding.
2. The cached F1 explanation for the **prior** preset remains in
   memory but is **not** displayed. If the user reopens the same token
   marker in the new preset, a fresh F1 call fires — see §7 cache key.
3. No "explanation may be stale" toast. Stream change implies stale.

---

## 6. Lazy fetch — loading and error states

### Failure-mode parity with F2

F1 follows the same **graceful-degradation philosophy** as F2 chips
(PRD §8.2 v0.3.1): transient errors never produce a "scary" UI, and
the rest of the panel keeps working. Specifically:

- Failures are **scoped to the marker that was clicked** — other
  markers, chips, diff, and Replace/Cancel are unaffected.
- Error copy is flat, gray, and offers a **retry**, not an apology.
  No red banners, no system alerts, no "Something went wrong"
  language.
- A failure is silent telemetry, not a user-facing failure: if the
  user dismisses the tooltip without retrying, the panel returns to
  the same state as if they'd never clicked the marker. The
  correction itself is still acceptable.
- The marker glyph does **not** change to indicate "this token had a
  failed explanation." A future click is treated as a fresh attempt.

The wall-clock timeout for the F1 call (engineer-set, default 8s)
follows PRD §8.2's pattern of being a **fraction of the main
correction timeout** — the user shouldn't wait longer for an
explanation than they did for the correction itself.

### Sequence

```
[user clicks marker]
  ↓
  marker state → `loading`
  tooltip slot expands (animated 120ms ease-out)
  tooltip body shows skeleton
  ↓
[F1 LLM call fires — POST /correction/{id}/explain {token}]
  ↓
  ┌──────────────────┬───────────────────────┐
  ↓ success          ↓ error / timeout      ↓ user closes mid-load
  cache result       inline error state     cancel request
  render reason+chip ("Couldn't load...")    tooltip collapses
  marker → `open`    marker → `open`        marker → `idle`
  emit telemetry     emit telemetry
```

### Loading skeleton (shown while waiting for first response)

- Tooltip slot is already expanded — no jumping when the response
  lands.
- Skeleton content:
  ```
  ╭──────────────────────────────────────╮
  │ ▓▓▓▓▓▓▓▓▓▓▓▓ ▓▓▓▓▓▓▓▓▓▓▓▓▓▓        │
  │ ▓▓▓▓▓▓▓▓▓▓                          │
  │ ▓ ▓▓▓▓▓                  [Got it]  │
  ╰──────────────────────────────────────╯
  ```
  - Two grey shimmer bars where the reason text will go (line 1 +
    line 2, line 2 shorter).
  - One small dot+chip skeleton on the bottom-left.
  - **The "Got it" button stays live during loading** so the user can
    bail out (cancel the in-flight request).
- Shimmer animation: linear gradient sweep, 1.4s loop. Reduced-motion:
  static gray fills, no animation.
- ARIA: `role="status"` `aria-live="polite"` on the skeleton — the
  reason text replaces it via `aria-live="polite"` so the screen
  reader announces it once.

### Latency expectation

- Target p50 ≤ 1.2s; p90 ≤ 2.0s (engineer to confirm against §8.2 LLM
  contract). If the call hasn't returned by **800ms**, the skeleton
  remains and a small `loading...` text appears under it (subtle,
  10pt, gray-500). This is a "we're still working" cue, not an error.

### Error state

If the call errors or times out (engineer-set timeout, default 8s):

```
╭──────────────────────────────────────────────╮
│ Couldn't load the explanation for this        │
│ change. Tap to retry.                  [Got it]│
╰──────────────────────────────────────────────╯
```

- Reason copy is replaced with a flat grey error message.
- Whole tooltip body becomes clickable to retry (cursor: pointer).
- Retry fires the same call; goes back to skeleton on retry.
- No category chip shown in the error state.
- ARIA: `role="alert"` so the error is announced once.
- Telemetry: `f1ExplainFailures` counter (matches `f2AuxFailures` in
  chip spec).

### Cancel-in-flight

If the user dismisses the tooltip (or closes the panel) while the F1
call is in flight, the request is **cancelled client-side**. The
correction record is not annotated with this token's explanation. On
next click of the same marker, a fresh call fires (no "ghost cache").

---

## 7. Caching

The F1 result is cached on the in-memory **correction record** keyed
by `(correctionId, token, mode, style)`. 4-tuple confirmed sufficient
by engineer (2026-04-29) — `mode == .translate` implicitly fixes
source language to Korean in v2.0, so source language is not a
separate cache dimension.

- **`correctionId` lifecycle**: issued at main-stream start; F1 and
  F2 aux tasks both share this ID. The same ID **persists across
  preset toggles** on the same correction — cache key separation is
  carried by `(mode, style)`, not by minting a new ID. Engineer-
  confirmed (2026-04-29).
- **2-tier cache**: panel-lifetime in-memory + persistent SQLite
  `explanation_json` (per Mistake Log row, see
  `MISTAKE-LOG-SPEC.md §10.2`). Memory cache invalidates on preset
  toggle (by `(mode, style)` key). SQLite row persists across panel
  closes so re-opening a correction in the Mistake Log detail pane
  still renders even after the memory cache has been dropped.
  Engineer-confirmed (2026-04-29).
- **Persistence**: corrections that the user accepts (Replace clicked)
  flush their cached F1 explanations into the Mistake Log row (PRD §6
  F3 — `cached F1 explanation when generated`). Corrections that get
  cancelled never persist; their cache is dropped with the panel.
- **Re-open is instant**: opening a marker whose explanation is
  already cached skips the loading skeleton entirely — the body
  renders synchronously on click.
- **Preset change invalidation**: see §5. Cache key includes
  `(mode, style)` so a new preset triggers a fresh fetch.

---

## 8. Accessibility

- **Tab order** (per PHASE1-SPEC.md §a11y, extended):
  ```
  preset pills → diff text inserts (existing) → markers (in DOM order)
  → chip row chips (per chip spec) → original-text region → buttons
  ```
- Each marker is a `<button type="button">` with
  `aria-expanded={isOpen}` and
  `aria-controls="f1-tooltip-{tokenId}"`.
- The tooltip body is `role="dialog"` `aria-labelledby="f1-tooltip-
  title-{tokenId}"`. The first line of the reason copy is the
  labelled title.
- Focus trap **within** the tooltip body: Tab from "Got it" wraps back
  to the marker (closes tooltip in the process). No deeper focus
  trapping — this is a small surface.
- `prefers-reduced-motion`:
  - Tooltip slot expansion: instant (no 120ms ease-out).
  - Loading skeleton: static gray, no shimmer.
  - Marker reveal after stream EOS: instant.
- Color contrast: marker `gray-400` on white = 3.18:1 (insufficient
  for body text but sufficient for **non-text icon** under WCAG 2.2;
  hover/focus moves it to mode-tint which clears 4.5:1 against panel
  background).
- VoiceOver:
  - Marker: "Why was 'to' added — info button, collapsed."
  - Open tooltip: "Why was 'to' added — info, expanded.
    added 'to' — verb 'want' takes a to-infinitive. Category: grammar.
    Got it, button."

---

## 9. Out of scope (defer to later)

These were considered and intentionally excluded from v2.0:

- **Per-token "show alternatives"**: F9 was folded into preset axis
  per PRD §6 F9. No alternative renderer in tooltip.
- **Manual mark-as-helpful / mark-as-confusing feedback**: signal
  density too low at v2.0; revisit when F4 dashboard ships.
- **Tooltip pinning** (multiple open at once): rejected for clutter +
  panel height. Reconsider only if user research shows users
  cross-referencing two explanations side-by-side.
- **Translation tooltips for translate mode**: translate mode hides
  the diff (PHASE1-SPEC.md). Markers therefore aren't rendered in
  translate mode at all — F1 tooltip is **polish-mode only** in v2.0.
- **Editing the explanation** (e.g. user notes): F3 Mistake Log detail
  pane is the place to annotate, not the live panel.

---

## 10. Engineering handoff

- Component: `F1ExplanationTooltip.jsx` (mock) → SwiftUI
  `F1ExplanationTooltipView` (real).
- API:
  - `func attachMarkers(diff: [DiffToken]) -> [MarkerSlot]`
    - Pure function, deterministic per the rules in §3.
  - `func explain(correctionId: UUID, token: TokenSpec, mode: CorrectionMode, style: CorrectionStyle) async throws -> F1Explanation`
    - Returns `{ reason: String, category: CategoryId }`.
    - Cancellable.
- State machine per marker:
  ```
  hidden → idle → loading ↔ open
                       ↓
                     error → loading (on retry)
  ```
- Accessibility identifiers: `f1-marker-{index}`,
  `f1-tooltip-{index}`, `f1-tooltip-dismiss-{index}` for UI tests.
- Telemetry counters (engineer names final):
  - `f1ExplainOpenCount`
  - `f1ExplainFromCacheCount`
  - `f1ExplainFailures`
  - `f1ExplainCancelledInFlight`

### Cross-cutting reflows

When the tooltip opens, the panel's vertical layout reflows. The
panel's overall height animates 200ms ease-out unless reduced-motion.
The button row never moves below the visible viewport — if the panel
is positioned near the screen bottom, the host should re-anchor
upward, same logic as Phase 1's edge-avoidance rule.

---

## 11. Open items (designer-side, not blocking implementation)

| ID | Item | Owner | When to resolve |
|---|---|---|---|
| F1-01 | Should the marker be `info.circle` or a numbered footnote (1, 2, 3) when there are 4+ markers in one panel? Footnotes scale better but feel academic. | designer | After v2.0 dogfood — collect "too many markers?" feedback |
| F1-02 | Should markers be hidden behind a single Settings toggle "Show explanations on corrections" (default on)? Some users might find them visually busy. | designer + PM | Settings redesign task #17 |
| F1-03 | ~~Should F1 explanations be re-fetched if the user re-runs the correction with the same preset (i.e. tap Polish→Casual→Polish→Casual)? Currently spec'd as cache-key-by-preset, so no — but worth checking against engineer's caching layer.~~ **Closed (2026-04-29).** Engineer reviewed cache key `(correctionId, token, mode, style)` and confirmed 4-tuple is sufficient + correctionId persists across preset toggles. Same-preset re-tap is a cache hit, no re-fetch — matches spec intent. `correctionId` is a v2.0-new identifier minted at main-stream start (v1 has none); see §7 Caching for the lifecycle note. | designer + engineer | ~~Engineer code review of this spec~~ — closed |
| F1-04 | **Shared `CorrectionContext(mode, style)` key type with F2.** Engineer's chip-spec ack (2026-04-29) noted that F1 tooltip cache key + F2 chip categorization share the same `(mode, style)` invariant — so the implementation could unify them as a single `CorrectionContext` value type rather than two duplicated key shapes. Designer-side: this is implementation refactor, doesn't change F1 spec semantics. Spec stays at `(correctionId, token, mode, style)`; engineer is free to package the `(mode, style)` tail into a `CorrectionContext` helper if it cleans the call sites up. | engineer | F1+F2 implementation — engineer's call |

These do not block engineer starting v2.0 implementation of F1.
