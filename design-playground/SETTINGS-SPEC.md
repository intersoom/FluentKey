# FluentKey — Settings (v2.0) spec

Companion to `Settings.jsx`. Visual mockup lives there; this file
captures the section grammar, copy, dependency-gating logic, retention
controls, "What FluentKey learned" placeholder, and the v1→v2
migration contract.

Sealed spec. Source-of-truth for the Settings window in v2.0.

---

## 0. Scope

**In scope (v2.0):**
- Settings window chrome + section structure
- Per-feature toggles (PRD §8.4): F1 / F2 / F3 (active in v2.0) +
  greyed-out placeholders for F6 / F7 / F8 (v2.1+)
- Account section: API key + model picker (carry-over from v1)
- Hotkey section (read-only display preserved from v1; rebind = v2.1)
- Retention controls (PRD §6 F3: Off / 90 days / 1 year)
- "Clear all data" button (always available)
- "What FluentKey learned about your English" placeholder section
  (full implementation gates on v2.1 F6 — placeholder copy + state)
- Dependency graph enforcement (F4/F5/F6/F8 require F3)
- Per-feature toggle dark mode + a11y
- v1 → v2 migration of existing prefs

**Out of scope (deferred):**
- Hotkey rebinding UI → v2.1
- F6 actual pattern memory editing — the surface lives here but the
  underlying personal-pattern data lands with F6 (v2.1)
- F8 spaced-repetition notification permission flow → v2.2 owns this
  including `UNUserNotificationCenter` request

---

## 1. Window chrome

### Identity

- Title bar copy: **"FluentKey Settings"**.
- Window class: standard macOS preferences window, opened via
  `Cmd+,` (the macOS convention) and from menu bar.
- Default size: **560 × 640pt**. Min size: **560 × 540pt** (width
  fixed, height adaptive). Width fixed because Settings is a
  read-and-poke surface, not a workspace — wider doesn't help.
- Single-window, brings to front on re-open.
- Frame autosave name: `"com.fluentkey.app.settings.frame"`.

### Tab structure

Native macOS preferences pattern: a row of tab icons across the top.

```
┌──────────────────────────────────────────────────────────────┐
│   ⚙       🔔       🔒       ⓘ                                │   ← tab strip (52pt)
│ General  Features Privacy About                              │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│   <active-tab content scrolls vertically>                    │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

### Tabs (4)

| Tab | Lead glyph | Sections |
|---|---|---|
| General | `gearshape` | OpenAI account, Model, Hotkey |
| Features | `slider.horizontal.3` | Logging, Learning features, Retention |
| Privacy | `lock.shield` | What FluentKey learned, Clear all data |
| About | `info.circle` | Version, attributions, link to Mistake Log help |

Tab active state: filled background using mode-neutral
`#E5E9F2` (light) / `#2D3340` (dark). Tab strip border bottom: 0.5pt
hairline at `rgba(0,0,0,0.08)` / `rgba(255,255,255,0.08)`.

Switching tabs is instant — no animation. The window height adapts to
the active tab's content height (within min/max bounds).

---

## 2. General tab

The carry-over from v1 plus a small refinement.

### 2.1 OpenAI account

```
OpenAI                                                          [SECTION HEADER]

API key
[ ────────────────────────────────────────────────  ]  [Test]
••••••••••••••••••••••••••••••••••••sk-12

Model
[ gpt-4o-mini  ▾ ]

Last test: ✓ key works (Apr 28, 14:32)
```

- API key field: `SecureField`, monospace font for the masked render.
  When the user clicks the field, it switches to plain text for editing
  (focus out re-masks). Same as v1 minus the visible plain text.
- "Test" button: triggers the existing `OpenAICorrectionService`
  smoke call. Result stored persistently in
  `lastTestResultAt` so the user can verify *when* the last
  successful test was, not just whether one happened.
- Model picker: `gpt-4o-mini` (default), `gpt-4o`. v2.0 adds no new
  models; abstraction lives in PRD §8.3 for v2.1+.
- Save button: removed in v2.0. Settings auto-save on field blur (the
  Save button in v1 was a holdover from form-style UIs and added
  friction). Test result feedback replaces the Save acknowledgment.

### 2.2 Hotkey

```
Hotkey                                                          [SECTION HEADER]

Trigger correction:                                  ⌃⌥C
                                                     Rebinding in a later version
```

- Read-only display preserved from v1.
- Right-side label "Rebinding in a later version" anchored at 12pt
  secondary. No edit button (would imply now-functionality).

---

## 3. Features tab

The heart of the v2.0 redesign.

### 3.1 Layout grammar

```
LOGGING                                                        [HEADER 11pt CAPS]

Categorize each correction                            [ ⚪ on  ]   F2
Tag corrections with up to 6 patterns (grammar, word
choice, register…). Powers the Mistake Log filter.

Save corrections to Mistake Log                       [ ⚪ on  ]   F3
Replaced corrections are stored locally on this Mac.
Open the Mistake Log anytime to review.

──────────────────────────────────────────────────────────────

LEARNING FEATURES                                              [HEADER 11pt CAPS]

Show inline explanations                              [ ⚪ on  ]   F1
Click a marker beside a change to see why FluentKey
made it.

Personal pattern memory                               [ ⚫ off ]   v2.1
Coming with v2.1. Will use your Mistake Log to make
corrections sharper for your specific patterns.

Practice mode                                         [ ⚫ off ]   v2.2
Coming with v2.2. Practice translating Korean to
English with FluentKey checking your work.

Spaced repetition reviews                             [ ⚫ off ]   v2.2
Coming with v2.2. Daily review cards from your
Mistake Log.

──────────────────────────────────────────────────────────────

DATA RETENTION                                                 [HEADER 11pt CAPS]

Keep my Mistake Log:                                  [ Forever  ▾ ]
   Forever  ·  1 year  ·  90 days  ·  Off (don't store)
```

### 3.2 Toggle row anatomy

| Region | Content |
|---|---|
| Title (16pt semibold, primary) | Feature name (user-meaningful, not feature-id) |
| Description (13pt regular, secondary) | One-sentence explanation of what the toggle does |
| Toggle (right-aligned) | Native-looking switch, on/off |
| Suffix label | Either feature id (`F1`, `F2`, `F3`) for active, or version tag (`v2.1`, `v2.2`) for placeholders. 11pt caps, tertiary text. |

Total row height: ~60pt depending on description wrap. Spacing
between rows: 16pt vertical. Spacing between sections: 24pt + 0.5pt
hairline divider.

### 3.3 Active vs placeholder state

| State | Visual | Toggle behavior |
|---|---|---|
| Active (F1/F2/F3) | Title primary, toggle live | Click toggles boolean |
| Placeholder (F6/F7/F8 in v2.0) | Title at 60% opacity, toggle disabled in **off** position, suffix shows version tag | No-op; tooltip "Coming in v2.1" / "v2.2" |
| Auto-disabled (dependency unmet) | Title primary, toggle disabled in current value, with explanation tooltip | No-op; tooltip "Enable Mistake Log first to use this feature." |

The auto-disabled state matters in v2.0 only when F3 is off (none of
F4/F5/F6/F8 are active in v2.0, but the gating UI still applies for
when v2.1 ships and the toggles light up). v2.0 spec covers the
behavior so it's already correct on day one of v2.1.

### 3.4 Default values

PRD §8.4 default policy:
```
explanationsEnabled         = true    // F1, low cost
categorizationEnabled       = true    // F2, low cost, primes Mistake Log usefulness
mistakeLogEnabled           = false   // F3, default OFF — opt-in per privacy contract
patternMemoryEnabled        = false   // F6, v2.1
practiceModeEnabled         = false   // F7, v2.2
spacedRepetitionEnabled     = false   // F8, v2.2
```

**Why F3 defaults to off**: PRD §6 F3 defines opt-in. Storing every
correction is a privacy commitment we should not assume. Onboarding
(Task #18) is where the user actively opts in. If the user skipped
onboarding (e.g., upgraded silently), F3 stays off until they flip it
here.

When F3 is off:
- F2 chips still render in the panel (categorization runs in-memory
  per correction; F2 doesn't strictly require F3).
- But the chips' click behavior changes: the chip click would normally
  deep-link into the Mistake Log filtered by category — with F3 off,
  the deep-link target is meaningless. **Decision:** chip click still
  opens the Mistake Log window, which then renders the "logging is
  off" empty state with an "Open Settings" CTA (per
  MISTAKE-LOG-SPEC.md §8.2). This is more discoverable than disabling
  the chip click silently.

### 3.5 Retention picker

- Surface: dropdown with 4 options (Forever / 1 year / 90 days / Off).
- "Off (don't store)" is functionally identical to F3 toggle off, but
  it's exposed here as a separate axis because users mentally
  separate "stop logging" from "stop logging AND I want this gone."
  - **Off** in retention = future corrections won't be saved AND
    existing ones get pruned to zero on the next app quit.
  - **F3 toggle off** = future corrections won't be saved, existing
    ones stay until retention prunes them.
- When user selects "Off" in retention, show a confirmation modal:
  "This will delete your Mistake Log on next quit. Switch to F3 off
  if you only want to stop saving new corrections." Buttons:
  `Cancel` (default), `Switch to F3 off` (jumps to that toggle),
  `Confirm Off retention` (destructive).
- Default: **Forever**.

---

## 4. Privacy tab

### 4.1 What FluentKey learned about your English

This is the v2.1 F6 surface, placeholder in v2.0.

```
WHAT FLUENTKEY LEARNED                                         [HEADER 11pt CAPS]

This space will fill in once you've accepted around 30 corrections
with the Mistake Log enabled.

FluentKey will list patterns it has noticed and is using to make
your corrections sharper — for example, "drops articles before
abstract nouns." You'll be able to remove or edit any pattern.

Coming with v2.1.

──────────────────────────────────────────────────────────────
```

- v2.0 renders as **placeholder copy only**. No hidden state, no
  collapsed list. Setting users' expectation early.
- The placeholder is only visible to users who have F3 enabled
  (otherwise the section hides — there's no signal building yet,
  and surfacing it would feel hollow).
- The "30 corrections" threshold matches PRD §A.1 v2.1 dashboard
  empty-state design ("12/30 corrections until insights unlock").
- When v2.1 lands, this section will populate with the actual pattern
  list. v2.0 spec doesn't lock the populated layout — that's v2.1's
  task.

### 4.2 Clear all data

```
CLEAR DATA                                                     [HEADER 11pt CAPS]

Clear all data
Removes the Mistake Log database, the API key, all toggles, and any
cached patterns. FluentKey will return to first-launch state.

[ Clear all data ]    ← destructive button styling
```

- Always available, regardless of toggle state — per PRD §8.5.
- Confirmation: native `NSAlert`. Title: "Clear all FluentKey data?"
  Body: "This removes your saved API key, the Mistake Log, all
  preferences, and any patterns FluentKey has learned. This cannot
  be undone." Buttons: `Cancel` (default), `Clear all data`
  (destructive).
- After confirm: app deletes
  `~/Library/Application Support/FluentKey/`, removes Keychain
  entries, resets `UserDefaults`. Quits and re-launches into
  first-launch state.
- This is a heavier action than F3 retention "Off" because it also
  drops the API key — separates "I'm done with FluentKey" from "I
  don't want logging" in the user's mental model.

### 4.3 Privacy summary copy

Above the "Clear all data" section, a short prose block that restates
the privacy contract:

```
FluentKey runs on your Mac. Your corrections, your API key, and
your Mistake Log all stay on this device. FluentKey doesn't have a
backend or analytics — it can't see your data, even by accident.

Corrections are sent directly to OpenAI when you trigger them. That's
the only network call FluentKey makes.
```

- Plain prose, 13pt regular, secondary text.
- This is **the** privacy explanation surface. Onboarding may
  duplicate this; it's deliberate (privacy benefits from being
  re-stated).

---

## 5. About tab

Minimal.

```
                ✦ FluentKey

           Version 2.0 (Build 142)

       Made for non-native English writers
        who want to ship clear sentences
                without losing flow.

  · Mistake Log help                    →
  · Acknowledgments                     →

```

- Centered identity block.
- Two link rows below: "Mistake Log help" (deep-links to a future
  in-app help — placeholder no-op in v2.0), "Acknowledgments" (opens
  GRDB / SwiftUI / etc license credits). Acknowledgments deferred to
  the engineer's existing pattern.

---

## 6. Dependency graph (visual contract)

PRD §8.4 mandates auto-disable on dependents when F3 is off. v2.0
implementation:

```
Toggle change → recompute dependency state → re-render disabled
states + tooltip
```

Visually, when F3 is off:
- F4/F5/F6/F8 toggle rows show as **placeholder** style (60% opacity)
  AND get the dependency tooltip on hover ("Enable Mistake Log
  first").
- The visual style is the *same* as v2.1+/v2.2+ "coming soon"
  placeholders, with the caveat that the tooltip differs:
  - "Coming with v2.1" → feature isn't built yet
  - "Enable Mistake Log first" → feature is built but its dependency
    is off
- Distinguishing the two is via the suffix label: "v2.1" / "v2.2"
  for not-built, vs the feature id ("F6", "F8") for built-but-gated.

This matters because in v2.1 users who have F3 off will see the
suffix flip from "v2.1" to "F6" — that's the signal that the feature
is now available, just not unlocked.

### Dependency tree

```
F1 (explanations)            standalone
F2 (categorization)          standalone (chips work without F3)
F3 (mistake log)             standalone
F4 (pattern dashboard)       requires F3       [v2.1]
F5 (mastery banner)          requires F3       [v2.1]
F6 (pattern memory)          requires F3       [v2.1]
F7 (practice mode)           standalone        [v2.2]
F8 (spaced repetition)       requires F3       [v2.2]
```

F7 doesn't require F3 because Practice Mode generates its own data
(user-typed attempts) — it can run without a backing Mistake Log.

---

## 7. v1 → v2 migration

When a v1 user launches v2 for the first time, the following migration
runs at app start (engineer-side; this section documents what the
Settings UI assumes):

| v1 pref | v2 destination | Behavior |
|---|---|---|
| `openai_api_key` (Keychain) | `openai_api_key` (Keychain) | Carried over verbatim |
| `model` (UserDefaults) | `model` (UserDefaults) | Carried over verbatim |
| `hotkey` (UserDefaults) | `hotkey` (UserDefaults) | Carried over verbatim |
| `lastStyle` (UserDefaults) | `lastStyle` (UserDefaults) | Carried over verbatim |
| (didn't exist in v1) | `explanationsEnabled = true` | New, defaulted |
| (didn't exist in v1) | `categorizationEnabled = true` | New, defaulted |
| (didn't exist in v1) | `mistakeLogEnabled = false` | New, opt-in |
| (didn't exist in v1) | `retentionPolicy = "forever"` | New, default |

After migration, the user sees onboarding (Task #18) which surfaces
the new toggles. Skipping onboarding (close button on first-launch
modal) leaves all defaults applied — F3 stays off until the user
opts in here.

The Settings window itself doesn't show migration UI ("we just
upgraded you to v2!") — the surface is the post-migration
steady-state. Onboarding owns the welcome / introduction.

---

## 8. Interaction model

### 8.1 Keyboard

| Key | Action |
|---|---|
| ⌘W | Close window |
| ⌘1 / ⌘2 / ⌘3 / ⌘4 | Switch to General / Features / Privacy / About tab |
| Tab | Cycle focus across interactive elements (toggles, fields, buttons) |
| Space | Toggle focused switch |
| Esc | Dismiss any modal (confirmation / NSAlert) |

### 8.2 Save semantics

- All Settings auto-save on **change** (not on field blur for fields,
  to keep the timing predictable). Toggles save instantly. Pickers
  save on selection change. Text fields save on focus loss + Cmd+S
  if held.
- No "Apply" button, no "Save" button. Reduces decision fatigue and
  matches macOS convention.
- Exception: the **Test** button on API key is explicit — you want
  the user to deliberately test, not auto-test on each character.

### 8.3 Tooltip timing

- Hover delay: 800ms (system standard).
- Tooltip text wraps at ~280pt width.
- Tooltips render as a native macOS tooltip (single-line preferred,
  but description-style tooltips for "Coming in v2.1" / "Enable
  Mistake Log first" are 2 lines max).

### 8.4 Destructive confirmations

All destructive actions use native `NSAlert` modals, not in-window
confirms:
- Retention "Off"
- "Clear all data"

This makes the ask hard to dismiss accidentally and is consistent
with the Mistake Log's row-delete confirmation (per
MISTAKE-LOG-SPEC.md §6.3).

---

## 9. Engineering integration notes

### 9.1 State location

```swift
final class Preferences {
    // existing v1 keys
    var hotkey: HotKeyBinding
    var model: String
    var lastStyle: CorrectionStyle

    // new v2 keys (defaults defined in §3.4)
    var explanationsEnabled: Bool
    var categorizationEnabled: Bool
    var mistakeLogEnabled: Bool
    var patternMemoryEnabled: Bool      // shipped, gated until v2.1
    var practiceModeEnabled: Bool       // shipped, gated until v2.2
    var spacedRepetitionEnabled: Bool   // shipped, gated until v2.2
    var retentionPolicy: RetentionPolicy  // .forever / .oneYear / .ninetyDays / .off
    var lastTestResultAt: Date?
    var lastTestResult: Bool?
}

enum RetentionPolicy: String, Codable {
    case forever, oneYear, ninetyDays, off
}
```

### 9.2 Settings window controller

- `SettingsWindowController` singleton (analogous to
  `MistakeLogWindowController`).
- Opens via `Cmd+,` and menu bar.
- Hosts a SwiftUI tab view with the four tabs above.
- Auto-saves to `Preferences` on each `@Published` change.

### 9.3 Dependency rule enforcement

- Encapsulate in a single `featureGate` function:
  ```swift
  func isFeatureEnabled(_ feature: Feature) -> Bool {
      switch feature {
      case .explanations:      return prefs.explanationsEnabled
      case .categorization:    return prefs.categorizationEnabled
      case .mistakeLog:        return prefs.mistakeLogEnabled
      case .patternMemory:     return prefs.patternMemoryEnabled && prefs.mistakeLogEnabled
      case .practiceMode:      return prefs.practiceModeEnabled
      case .spacedRepetition:  return prefs.spacedRepetitionEnabled && prefs.mistakeLogEnabled
      }
  }
  ```
- Every feature-read site calls this. Settings UI uses the same
  function to decide enabled/disabled visual state.

### 9.4 "Clear all data" implementation

- File ops: delete `~/Library/Application Support/FluentKey/`
  recursively.
- Keychain: remove entries under the FluentKey service identifier
  (uses `SecureStore.removeAll`).
- UserDefaults: `removePersistentDomain(forName: bundleIdentifier)`.
- Restart: relaunch via `NSWorkspace.shared.openApplication(...)`
  + `NSApp.terminate(nil)`.

### 9.5 Retention pruning

- Runs at app quit (`applicationWillTerminate`).
- Based on `retentionPolicy`:
  - `forever`: no-op
  - `oneYear`: delete rows with `created_at < now() - 365d`
  - `ninetyDays`: delete rows with `created_at < now() - 90d`
  - `off`: delete all rows (full table truncate, vacuum)
- Engineer note: vacuum after `off` to reclaim disk; for the cap
  cases, vacuum is unnecessary in v2.0 because the cap deletions are
  small per quit.

---

## 10. Accessibility

- All toggles `role="switch"` with `aria-checked` reflecting state.
- Disabled toggles `aria-disabled="true"` AND `tabindex="0"` (still
  focusable so screen readers describe them, but not actionable —
  matches CHIP-SYSTEM-SPEC.md §10 read-only chip pattern).
- Section headers `role="heading"` level 2.
- Tab buttons `role="tab"`, with `aria-selected` reflecting active tab.
- Tab panel `role="tabpanel"`, `aria-labelledby` referencing the
  active tab button.
- Color contrast: all toggle states verified WCAG AA at 13pt regular.
- Reduced motion: tab switch instant in all cases (already; no
  motion to disable). Modal entrance/exit follows the system default
  (NSAlert respects the system setting).
- Focus rings: 2pt ring at mode-neutral `#6B8DEB` 40% alpha around
  any focused element.

---

## 11. Open items

1. **Hotkey rebinding UI for v2.1**: Settings General tab needs a
   slot for this. v2.0 leaves the read-only display in place.
   Designer-side note: the v2.1 task will add a hotkey-capture
   surface — recommend `KeyCombinationCapture`-style modal that
   listens for the next keypress.
2. **Onboarding ↔ Settings cohesion**: Task #18 will design the
   first-launch modal. The toggle copy in this spec should be
   reused verbatim in onboarding so users see the same language
   twice (pattern reinforcement).
3. **What FluentKey learned populated layout (v2.1)**: layout TBD
   in v2.1 F6 task. v2.0 placeholder copy here is final.
4. **F2 chip click when F3 off**: spec §3.4 calls for chip click
   opening Mistake Log → "logging off" empty state. Engineer to
   confirm this routing is acceptable; alternative is silent disable
   (rejected here as discoverability hostile).

---

## 12. Visual reference handoff

`Settings.jsx` (sibling file) renders:
- All 4 tabs
- Light + dark mode for each
- F3 on (default) + F3 off (dependency disabled state) for the
  Features tab
- All-data-clear modal in light mode

The JSX is the visual reference. SwiftUI translation:
- Tab strip → SwiftUI `TabView` with `.toolbarBackground`
- Toggle row → `Toggle` with custom `.toggleStyle` if native rendering
  doesn't match
- Retention picker → `Picker` with `.menuStyle`
- Section headers → `Text("LOGGING").textCase(.uppercase)` with
  appropriate font weight + tracking
