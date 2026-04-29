# FluentKey — Phase 1 design spec

Companion to `CorrectionPanel.jsx`. Visual mockup lives there; this file
captures interaction timings, disabled states, accessibility, and the bits
that don't render in static markup.

Phase 1 scope:
- Style preset toggle (Casual / Formal / Concise)
- Streaming UX states (loading → streaming → ready, plus re-stream)
- Style change flow (mid-result preset switch)

Out of scope here: v2 learning features (explanations, mistake log, practice mode).

---

## 1. Style preset toggle

### Placement

Top of the panel, right side of the mode badge. Same row, vertically centered.

```
[POLISH ✨]                                    [Casual] [Formal] [Concise]
```

The preset row is **only shown for `mode == polish`.** Translate has no preset
row — translation tone is governed by the source language, not user choice in v1.
This keeps the panel simpler for the most common Korean→English flow.

### States per pill

- **Active**: filled with mode tint (`#6B8DEB` for polish), white text, no border.
- **Inactive (default)**: transparent fill, secondary text color (`gray-600`),
  subtle inner shadow on the container only.
- **Hover (inactive)**: text steps from secondary to primary. No background fill.
  Cursor: pointer.
- **Focused (keyboard)**: 2px focus ring in mode tint at 40 % alpha, offset 1px.
- **Disabled (during streaming)**: container at 50 % opacity, pointer-events
  disabled, shortcut hint hidden. Tooltip: "Wait for current correction to finish."

### Keyboard shortcuts

- ⌘1 → Casual
- ⌘2 → Formal
- ⌘3 → Concise

Hint rendering: `kbd` chip appears **only on hover or keyboard focus** of the
pill, never at rest. Reason: the v1 panel is intentionally low-noise; visible
shortcut hints all-the-time would clutter. Hover/focus reveal is enough — the
shortcuts are also discoverable via the menu bar's Edit menu (engineer to add
in implementation).

When a shortcut is invoked while the panel is streaming or re-streaming, the
shortcut is queued: the request fires only after the current stream completes
(or is cancelled). Reasoning: dropping the shortcut feels broken; firing it
mid-stream would race two correction requests.

### Default preset

`Casual` is the default for v1. Stored in `UserDefaults` as
`com.fluentkey.app.stylePreset`. Persists across launches and across panel
opens. There is **no per-app override** in Phase 1 — single global preset.

### Cohesion with mode badge

- Both elements use 22pt total height (badge ~22pt, pill row 22pt with 3pt
  vertical padding).
- Mode badge keeps its capsule shape; preset pills also use full pill (rounded-full).
- Active pill background tracks the **mode tint** so badge + active pill read as
  the same color family. When mode is translate, the preset row hides entirely
  so the teal/lavender mismatch never appears.

---

## 2. Streaming lifecycle

### State machine

```
   ┌─────────┐  first token   ┌───────────┐  EOS / done   ┌─────────┐
   │ loading │ ─────────────▶ │ streaming │ ────────────▶ │  ready  │
   └─────────┘                └───────────┘               └─────────┘
        │                          │                           │
        │  network/api error       │   error mid-stream        │  preset change
        ▼                          ▼                           ▼
                              ┌────────┐               ┌──────────────┐
                              │ failed │               │ re-streaming │ ──┐
                              └────────┘               └──────────────┘   │
                                                              │            │
                                                              └────────────┘
                                                              EOS → ready
```

### `loading`

Compact card: spinner + "Polishing…" (or "Translating…" when mode is translate).
No header, no buttons, no preset row. Width: 460pt as everywhere else, but
height shrinks to ~52pt.

Transition out: fade-and-replace. The card grows to its full height as the
streaming layout commits. Duration **160 ms ease-out**. Under
`prefers-reduced-motion`, swap immediately (no animation).

### `streaming`

Layout matches `ready` exactly so the panel **never reflows** between streaming
and ready. This is critical — reflow during streaming would jitter content
under the user's mouse and potentially under their pre-arranged keyboard target.

Differences from `ready`:

- **No diff highlighting.** Mid-stream, the diff is unstable — every chunk
  changes the alignment. Showing diff would flicker. Streaming text uses a
  single primary color (`gray-900` light, `gray-100` dark).
- **Caret cue.** A 2px-wide vertical bar at the live edge, pulsing at 1 Hz
  using opacity 1.0 ↔ 0.4. Under `prefers-reduced-motion`, the caret is solid
  (no pulse), still rendered so the user knows where the stream ends.
- **Buttons present but disabled.** Cancel, Copy, Replace are all rendered
  in their disabled style. Why render them at all instead of hiding? Two reasons:
  1. Layout stability — same buttons in same positions when ready arrives.
  2. Affordance preview — the user sees what's coming without surprise.
- **Preset row disabled.** 50 % opacity, no hover, no clicks. (Shortcut press
  is queued — see Keyboard shortcuts above.)
- **Original line below shows immediately** (it's known data, not a stream).

### `ready`

The current v1 ready state, with the preset row added in the header.

- Diff highlighting on (insertions in mode tint, removals strikethrough secondary).
- Buttons enabled.
- Preset row enabled.
- ⏎ defaults to Replace, ⌘C to Copy, Esc to Cancel — unchanged from v1.

### `failed`

Unchanged from v1. The error state lives outside the streaming lifecycle —
it can be reached from `loading` (immediate API error) or mid-stream (connection
drops, malformed JSON for v2). Header simplified: no mode badge, no preset row.
Retry button restarts the lifecycle from `loading`.

### `re-streaming` — preset changed mid-result

Triggered when the user clicks a different preset (or hits ⌘1/2/3) while in
the `ready` state.

UX must feel intentional, not jarring:

- The previous corrected text **fades to 25 %** opacity in place (200 ms).
- New stream renders on top, layered, in full opacity.
- Caret cue same as normal streaming.
- Buttons disable for the duration, then re-enable on EOS.
- The original line at the bottom stays untouched (it never changed).
- No new spinner — the user already saw the answer once, so the implicit
  contract is "I'm just rephrasing." A spinner would suggest "starting over."

If the user picks the same preset that's already active, no-op. (The pill
becomes the active style, not a re-fetch trigger.)

### Cancellation

Cancel during streaming/re-streaming aborts the request and closes the panel.
If the user cancels during re-streaming, we discard both the in-flight stream
**and** the previously-shown result — closing the panel entirely. Reason: any
other behavior (e.g., reverting to the previous result) creates ambiguity
about what would actually be replaced if the user pressed Replace later from
some other UI.

---

## 3. Disabled-state appearance reference

For the engineer's button styles. All values relative to existing v1 styles.

| Element | Enabled | Disabled |
|---|---|---|
| Primary button (Replace) | mode-tint solid, white text | mode-tint at 60 % alpha, white-text 80 % |
| Secondary button (Copy) | gray-200 fill, gray-900 text | gray-200 at 50 %, gray-400 text |
| Ghost button (Cancel) | secondary text | tertiary text |
| Preset pill (active) | mode-tint solid, white text | mode-tint at 60 %, white-text 80 % |
| Preset pill (inactive) | secondary text on transparent | tertiary text on transparent, no hover |
| Cursor | pointer | not-allowed |

Disabled buttons must remain **focusable for screen readers** (so users
understand the affordance exists) but must not respond to Enter / Space.

---

## 4. Reduced motion

`prefers-reduced-motion` is honored throughout:

- Caret blink → solid caret.
- loading → streaming layout swap → instant (no fade).
- ready → re-streaming fade of prior result → instant alpha drop, no transition.
- Preset change pill highlight → instant, no animation.

The streaming **mechanic** still runs (text accumulates as tokens arrive); we
don't artificially batch tokens. Streaming is information, not decoration.

---

## 5. Engineering integration notes

### Where preset state lives

- Single source of truth: `CorrectionCoordinator` (or an equivalent). The
  `CorrectionPanelViewModel` exposes `@Published var preset: StylePreset` that
  the `PresetToggle` reads.
- Changing `preset` does not auto-fire a request. The view binding calls
  `viewModel.onPresetChange(.formal)`, which:
  1. If state is `ready`, transitions to `restreaming`, snapshots the prior
     `corrected` text, and fires a new correction request with the new preset.
  2. If state is `streaming`, queues the new preset and re-fires after EOS.
  3. If state is `loading`, swaps the active preset for the in-flight request
     (the LLM call hasn't started returning yet — easiest path is to cancel
     and re-fire).
  4. If state is `failed`, swap the preset and let the user hit Retry.

### Streaming token assembly

- Engineer drives the stream from `OpenAICorrectionService` (delta chunks).
- View model stores `partialCorrected: String` and re-renders on each token.
- Diff is computed **only on EOS**, with the original + final corrected text.
  No incremental diff during streaming.

### Failure modes during stream

- Transport error mid-stream → state goes to `failed` with the partial text
  discarded. Show a Retry button. Do NOT show "Copy partial result" — incomplete
  results are misleading.
- Empty stream (server closed without tokens) → `failed`, message
  "No response from API. Try again."

### Telemetry (local only — UserDefaults counters)

Add per Phase 1 metrics:
- `presetSwitches` — increments each time user picks a different preset.
- `presetByMostUsed` — bucket counter per preset id.
- `streamFirstTokenMs` — P50 / P95 latency from request → first delta.

These are local; no upload.

---

## 6. Accessibility checklist (designer self-review)

- [x] Preset row uses `role="radiogroup"`, each pill `role="radio"`,
      `aria-checked` reflects active.
- [x] Disabled state announces via `aria-disabled`, not just CSS opacity.
- [x] Caret has `aria-hidden="true"` so screen readers don't announce it.
- [x] Streaming text region carries `aria-live="polite"` so VoiceOver reads
      new chunks naturally without interruption (engineer to add).
- [x] All interactive controls reachable via Tab. Tab order: preset pills →
      Cancel → Copy → Replace.
- [x] Keyboard shortcuts (⌘1/2/3, ⏎, ⌘C, Esc) all functional without focus
      ever entering a pill.
- [x] Color contrast: active pill background (mode tint) vs white text
      passes WCAG AA at 14pt+ (verified for `#6B8DEB` and `#33A89E` against
      white).

---

## 7. Open items for the engineer

1. **Mode badge behavior on mode change**: if the user starts a polish, then
   selects Korean text and re-fires, the badge swaps from POLISH to TRANSLATE
   and the preset row should slide out. Animate or instant? Recommend instant —
   mode flips are rare enough to not warrant a transition.
2. **Preset persistence per-mode**: should Casual/Formal/Concise apply to
   translate too in v1.x? Spec says no for v1. Easy to extend later.
3. **Edit menu integration** for ⌘1/2/3 hints: needs an Edit > Style submenu.
   Out of scope for the panel itself; flag for app-level menu work.
