# FluentKey — v2 Onboarding spec

Companion to `Onboarding.jsx`. Visual mockup lives there; this file
captures the modal flow, copy, branching for new vs returning users,
the opt-in mechanics for F2 / F3, accessibility, and what happens
when the user skips.

Sealed spec. Source-of-truth for the v2.0 first-launch onboarding.

---

## 0. Scope

**In scope (v2.0):**
- First-launch modal flow shown on the **first launch of v2** for
  any user (new or v1-upgrading)
- Two entry paths: net-new (no API key, no v1 history) vs returning
  v1 user (existing API key, has been using v1)
- Per-feature opt-in surfaces for F2 (categorization) and F3
  (Mistake Log)
- Identity framing: "fix primary, learn moat"
- F1 explanations: opt-out only (default ON, mentioned for awareness)
- Skip-anytime escape hatch
- Dark mode + reduced motion + a11y
- Onboarding completion contract: never shown again, with a "show me
  again" affordance in Settings → About

**Out of scope (deferred):**
- F6 / F7 / F8 onboarding — those features land with v2.1+ and own
  their own onboarding moments
- Tutorial/coachmark inside the correction panel itself — out of
  scope; the panel is self-explanatory in Phase 1
- Re-onboarding when v2.1+ ships (engineer to handle that as a
  feature-discovery banner, not a full re-onboarding)

---

## 1. Modal chrome

### Identity

- Window class: a custom **NSWindow** styled as a centered modal
  card. Not a sheet (sheets attach to a parent window — onboarding
  has no parent at first launch).
- Size: **560 × 600pt**. Width fixed across all steps; height
  adapts within ±40pt depending on step content. The fixed width
  sets a comfortable reading line length (~70 chars at 14pt).
- Position: centered on the active screen at launch. User can drag.
- Close behavior: close button (`x` in top-right corner, native
  position) is **enabled at all times** — onboarding is skip-able.
  Closing on any step counts as "user skipped" (see §6 skip
  semantics).
- Focus: trap focus inside the modal (Tab cycles within); Esc
  triggers skip with no extra confirmation.

### Surface

| Surface | Light | Dark |
|---|---|---|
| Modal | `#FFFFFF` | `#1C1C1E` |
| Modal border / shadow | `0 24px 48px rgba(0,0,0,0.18)` | `0 24px 48px rgba(0,0,0,0.55)` |
| Hairline | `rgba(0,0,0,0.08)` | `rgba(255,255,255,0.08)` |

- Modal corner radius: **12pt**.
- Inner padding: 32pt horizontal, 28pt vertical.

### Step indicator

A 5-pill dot row at the top of the modal showing progress:

```
●  ●  ●  ○  ○                 ✕
```

- Active dot: filled mode tint (`#6B8DEB`).
- Completed (already-passed) dot: filled mode tint at 60% alpha.
- Future dot: empty circle, tertiary border.
- Dot size: 6pt. Spacing: 8pt.
- The dot row is visible on every step except the welcome (step 1),
  where it's hidden so the welcome doesn't feel like "step 1 of N"
  — it feels like a single moment.

---

## 2. Flow structure

### High-level sequence

```
Step 1: Welcome           → 2
Step 2: How it works      → 3
Step 3: API key           → 4 (returning users skip this if v1 key migrated)
Step 4: Per-feature opt-in → 5
Step 5: You're set        → close + complete
```

5 steps total in the new-user path. Returning v1 users skip step 3 if
their v1 API key has been migrated (see §5.3), making it 4 steps.

### Step 1 — Welcome

```
┌──────────────────────────────────────────────────────────────┐
│                                                          ✕   │
│                                                              │
│                          ✦                                   │
│                                                              │
│                FluentKey 2.0                                 │
│                                                              │
│   FluentKey now learns from every correction you accept,     │
│   so it can sharpen your English over time — without ever    │
│   leaving your writing apps.                                 │
│                                                              │
│   Let's set you up. (~ 1 minute)                             │
│                                                              │
│                                                              │
│              [ Get started ]                                 │
│                                                              │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

- Lead glyph: `✦` (matches the AppIcon symbolic mark) at 48pt, mode
  tint.
- Title: 22pt bold, primary text.
- Body copy: 14pt regular, secondary text, max 70 chars/line.
- Single CTA: "Get started" — primary mode-tint button.
- No Skip button on step 1 (Esc still works); the close button does
  the same job.
- Returning v1 users see slightly different body copy:
  ```
  Welcome back. You're upgrading to FluentKey 2.0 — same fast
  corrections, with a new learning loop layered on top.
  Let's walk through what's new. (~ 1 minute)
  ```

### Step 2 — How it works

```
┌──────────────────────────────────────────────────────────────┐
│  ●  ●  ●  ○  ○                                          ✕   │
│                                                              │
│   How FluentKey works                                        │
│                                                              │
│   ┌─────────────────────────────────────────────────────┐    │
│   │  ⌨︎  You write — anywhere on your Mac                │    │
│   └─────────────────────────────────────────────────────┘    │
│                              ↓                               │
│   ┌─────────────────────────────────────────────────────┐    │
│   │  ⌃⌥C  You hit the hotkey                            │    │
│   └─────────────────────────────────────────────────────┘    │
│                              ↓                               │
│   ┌─────────────────────────────────────────────────────┐    │
│   │  ✨  FluentKey gives you a fluent rewrite to        │    │
│   │      Replace inline                                  │    │
│   └─────────────────────────────────────────────────────┘    │
│                              ↓                               │
│   ┌─────────────────────────────────────────────────────┐    │
│   │  📚  Each correction becomes a data point about     │    │
│   │      your English — surfaced in the Mistake Log     │    │
│   └─────────────────────────────────────────────────────┘    │
│                                                              │
│              [ Skip ]            [ Continue ]                │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

- 4-card vertical flow. Each card: 64pt tall, full width minus
  margins, rounded 8pt, surface = `#F8F9FA` light / `#28282A` dark.
- Cards 1–3 explain the existing v1 loop (familiar to v1 users,
  net-new for fresh users).
- Card 4 introduces the v2 layer.
- Skip button: secondary text, left-anchored.
- Continue button: primary mode-tint, right-anchored.
- Returning v1 users get the same step — re-stating the loop is
  cheap and frames the v2 addition naturally.

### Step 3 — API key (new users only)

```
┌──────────────────────────────────────────────────────────────┐
│  ●  ●  ●  ○  ○                                          ✕   │
│                                                              │
│   Your OpenAI API key                                        │
│                                                              │
│   FluentKey calls OpenAI on your behalf when you trigger     │
│   a correction. The key stays on your Mac — FluentKey has    │
│   no backend.                                                │
│                                                              │
│   API key                                                    │
│   [ ────────────────────────────────────────────────  ]      │
│   [ Test key ]                                               │
│                                                              │
│   Don't have one?                                            │
│   Open platform.openai.com → API Keys → Create new           │
│                                                              │
│              [ Skip for now ]      [ Continue ]              │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

- API key field: standard SecureField look, full-width.
- Test button below: tests the key against OpenAI.
- Test result shows inline below the button:
  - ✓ "Key works. Continue to the next step."
  - ✗ "Couldn't reach OpenAI with this key. Check it and try again."
- Skip button is labeled "Skip for now" (more permissive copy than
  bare "Skip") because users without a key need a graceful escape.
  - Skipping here disables the panel until a key is added in
    Settings. Onboarding ends with a soft warning at step 5
    indicating this state.
- "Continue" remains enabled regardless of test result; testing is a
  helpful affordance, not a gate. A user might paste a key they
  trust and want to verify later.
- For returning v1 users with a migrated key: this step is skipped
  entirely. The system shows step 4 next.

### Step 4 — Opt-in to learning features

This is the critical step.

```
┌──────────────────────────────────────────────────────────────┐
│  ●  ●  ●  ●  ○                                          ✕   │
│                                                              │
│   Choose what FluentKey can learn from                       │
│                                                              │
│   These features are all optional. You can change any of     │
│   them later in Settings.                                    │
│                                                              │
│   ┌──────────────────────────────────────────────────────┐   │
│   │ Show inline explanations                  [ ⚪ on ]  │   │
│   │ Click a marker beside a change to see why            │   │
│   │ FluentKey made it.                                   │   │
│   │ → No data leaves your Mac for this.                  │   │
│   └──────────────────────────────────────────────────────┘   │
│                                                              │
│   ┌──────────────────────────────────────────────────────┐   │
│   │ Categorize each correction               [ ⚪ on ]   │   │
│   │ Tag corrections with patterns like grammar, word     │   │
│   │ choice, register.                                    │   │
│   │ → Powers the Mistake Log filter.                     │   │
│   └──────────────────────────────────────────────────────┘   │
│                                                              │
│   ┌──────────────────────────────────────────────────────┐   │
│   │ Save corrections to Mistake Log          [ ⚫ off ]  │   │
│   │ Each correction you accept is stored locally on      │   │
│   │ this Mac so you can review your patterns.            │   │
│   │ → Stays on this device. Never uploaded.              │   │
│   └──────────────────────────────────────────────────────┘   │
│                                                              │
│              [ Skip ]            [ Continue ]                │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

#### Per-feature toggle row

| Region | Style |
|---|---|
| Title (15pt semibold, primary) | Same copy as Settings.jsx FeatureRow titles |
| Toggle (right) | Same `Switch` component as Settings |
| Body (13pt secondary) | 1-2 sentences; matches Settings desc |
| Privacy line (12pt tertiary, lead `→`) | New for onboarding: explicit privacy phrasing |

The "→" privacy line is **onboarding-specific** — it doesn't appear
in Settings — because this is the moment the user decides, and
explicit privacy framing is what earns trust.

#### Defaults shown

- F1 (explanations): **ON** — low-cost, no storage.
- F2 (categorization): **ON** — runs in-memory, primes the Mistake
  Log if F3 is enabled later.
- F3 (mistake log): **OFF** — opt-in by default per PRD §6 F3.

The user can flip any of these before continuing. The toggle states
write to `Preferences` immediately on change (same as Settings auto-
save); Continue only confirms the choice.

#### Skip semantics for step 4

- Skipping leaves the toggles at their current rendered values
  (defaults if user never touched them).
- This is the same as Continue — skip and Continue have identical
  effect on persistent state. The labels differ to communicate
  intent: Continue = "I considered this", Skip = "I don't care
  right now."
- Step 5 will remind the user they can change anything in Settings.

### Step 5 — You're set

```
┌──────────────────────────────────────────────────────────────┐
│  ●  ●  ●  ●  ●                                          ✕   │
│                                                              │
│                          ✓                                   │
│                                                              │
│                You're set                                    │
│                                                              │
│   FluentKey is ready. Hit ⌃⌥C anywhere on your Mac and       │
│   start writing.                                             │
│                                                              │
│   Anything you change your mind about lives in Settings →    │
│   Features (Cmd+,).                                          │
│                                                              │
│              [ Open a writing app ]                          │
│                                                              │
│              [ Done ]                                        │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

- Lead glyph: `✓` (40pt, mode tint).
- Title: 22pt bold.
- Two CTAs:
  - "Open a writing app": optional helper, launches Notes via
    `NSWorkspace.shared.launchApplication("Notes")`. Quick path to
    the user's first try.
  - "Done": closes the modal, marks onboarding complete (see §5.1
    completion contract).

#### Conditional warning bar

If the user skipped the API key step (step 3), step 5 prepends a
warning bar:

```
   ⚠   You haven't added an API key yet — corrections will fail
       until you add one in Settings.
   [ Open Settings now ]
```

- 13pt regular, warning color `#F59E0B`.
- Includes a primary button to jump straight to Settings → General.
- Without this warning, users will hit the panel, get an error,
  and have a confusing first impression. This is the only place we
  surface a hard requirement.

---

## 3. Branching: returning v1 users

The flow has two entry paths.

### Detection

At app start, check:
- `Preferences.didCompleteOnboarding` is the canonical "have we
  shown onboarding?" flag (default false).
- For users upgrading from v1, this defaults to false (v1 didn't
  set it), so onboarding triggers.
- We **also** check whether `secureStore.string(for: "openai_api_key")`
  returns a non-nil value (set by v1) — this distinguishes a
  returning v1 user from a fresh install.

### Differences

| Element | Net-new | Returning v1 |
|---|---|---|
| Step 1 title | "FluentKey 2.0" | "Welcome back" |
| Step 1 body | First-time framing | "Upgrading to v2.0 — same fast corrections, new learning loop on top" |
| Step 2 | Same | Same (re-stating the loop is fine; cheap) |
| Step 3 | Shown | **Skipped** (key migrated already) |
| Step 4 | F1 ON, F2 ON, F3 OFF | F1 ON, F2 ON, F3 OFF (same defaults) |
| Step 5 | Standard | Standard, no API-key warning since key is present |
| Total steps | 5 | 4 |

The v1 user does **not** see existing v1 settings rehashed (model
choice, hotkey). Those are already configured to their preference;
the v2 onboarding only covers what's new. If they want to revisit
v1-era settings, Settings → General is one click away.

### Step indicator adjustment

When step 3 is skipped, the step indicator shows 4 dots, not 5:

```
●  ●  ●  ○                    ← step 2 of 4 (returning user)
```

The dot count adapts; the user never sees "skipped" UI for step 3.

---

## 4. Identity framing — "fix primary, learn moat"

Per task brief and PRD §7 UX principle "Fix remains primary, learn is
the moat." This is delicate copywriting territory; the spec locks the
exact phrasing for each step:

- **Step 1**: "FluentKey now learns from every correction you
  accept, so it can sharpen your English over time — without ever
  leaving your writing apps." → emphasizes that fix flow is
  unchanged, learning is layered.
- **Step 2 card 4**: "Each correction becomes a data point about
  your English — surfaced in the Mistake Log" → introduces the data
  point concept without making it sound like surveillance.
- **Step 4 intro**: "These features are all optional. You can
  change any of them later in Settings." → opt-in framing, signals
  that the user is in control.
- **Step 5**: "Anything you change your mind about lives in Settings."
  → reaffirms control.

The word "learn" appears 3 times across the flow. It's intentional —
v2 is repositioning around learning, but the word "fix" / "correction"
appears 7 times (more often) so the user's mental model stays
correction-first.

---

## 5. Completion contract

### 5.1 What "complete" means

Onboarding is complete when:
- The user clicks "Done" on step 5, OR
- The user clicks the close button on any step, OR
- The user presses Esc on any step.

In all three cases:
- `Preferences.didCompleteOnboarding = true`
- `Preferences.onboardingCompletedAt = Date()` (for telemetry only,
  per PRD §8.6 local UserDefaults counters)
- The modal does not auto-show again on subsequent launches.

### 5.2 "Show again" affordance

Settings → About tab includes a quiet link:

```
Replay onboarding   →
```

- Clicking this opens onboarding again with the user's current state
  (toggles reflect their current Preferences, not defaults).
- Useful when v2.1 ships and the user wants to revisit; also useful
  for QA / manual testing.

### 5.3 v1 → v2 migration interaction

The v1 → v2 migration runs **before** onboarding. Sequence:
1. App launches.
2. Migration code runs: copies v1 keychain entry, UserDefaults
   model/hotkey, sets v2 toggle defaults.
3. Onboarding modal renders, with the now-migrated state already
   applied.

This means the API key check in §3 entry path detection sees the
migrated key as "already set" — which is correct, because from the
v2.0 codebase's perspective, it is.

If migration fails partway (e.g., Keychain unreadable), onboarding
behaves as net-new (no API key) and the user sees step 3. This is
graceful: the worst case is the user re-enters their key.

### 5.4 Skip ≠ disabled

A user who skips onboarding ends up with:
- F1 ON
- F2 ON
- F3 OFF
- API key as currently configured (from v1 if migrated, else empty)

This is exactly the same state as if they'd Continue'd through every
step without changing anything. Skip is not a punishment — it's a
respect for users who don't want a tour.

---

## 6. Interaction model

### 6.1 Keyboard

| Key | Action |
|---|---|
| Tab | Cycle focus within modal |
| Enter | Activate primary CTA (Continue / Done / Get started) |
| Esc | Close modal (counts as skip per §5.1) |
| Space | Toggle focused switch on step 4 |
| ⌘W | Close modal (same as Esc) |

- Initial focus on each step lands on the primary CTA, not the close
  button — encourages forward motion.
- Step 3 API key field gets initial focus when the step is reached
  (auto-focus the input).
- Step 4 first toggle gets initial focus.

### 6.2 Step transition

- Forward (Continue): instant. No animation. The modal content
  swaps; the step dots tick over to the next state.
- Backward navigation: **not supported in v2.0**. Onboarding is
  forward-only. If the user wants to revisit a setting, Settings is
  one keystroke away (Cmd+,) and reachable from step 5's body copy.
  Adding back-step would surface a "back" affordance and clutter the
  CTAs without providing real value (5 steps total, none with
  decisions that depend on previous steps).

### 6.3 Reduced motion

- All step transitions are already instant; nothing to disable.
- The step indicator dot fill is a 1-frame swap; no transition.
- API key test result appearance: no fade in v2.0 to keep
  reduced-motion compliance trivial.

---

## 7. Accessibility

- Modal is announced as `role="dialog"` `aria-modal="true"`,
  `aria-labelledby` referencing the step title.
- Step indicator: `role="progressbar"` with `aria-valuenow` and
  `aria-valuemax` reflecting step number.
- Each toggle row on step 4 wraps title + body + toggle so the
  screen reader reads the description alongside the switch state.
- Skip button is always present (visible or via Esc) — a11y
  guidelines require an obvious dismissal path on modal dialogs.
- API key field has `aria-describedby` pointing to the test-result
  text when one exists.
- Color contrast verified WCAG AA at 14pt regular for all body
  copy and at 22pt bold for titles. Mode tint on white background
  passes 4.5:1 at 14pt+ (already verified for `#6B8DEB` in
  PHASE1-SPEC.md §6).
- Focus rings: 2pt mode-tint at 40% alpha, 1pt offset, on any
  focused interactive element.

---

## 8. Engineering integration notes

### 8.1 Trigger logic

```swift
func shouldShowOnboarding() -> Bool {
    !preferences.didCompleteOnboarding
}
```

Run at `applicationDidFinishLaunching`, after migration. If true,
present the onboarding window before any panel registration becomes
visible.

### 8.2 State transitions

- The modal is one window controller (`OnboardingWindowController`)
  hosting a SwiftUI `OnboardingView` with a `@StateObject` view
  model that tracks current step + branch (new vs returning).
- Branch is computed once on init: `branch = .returning if hasV1Key
  else .new`. It does not change mid-flow.
- The view model exposes `currentStep`, `goNext()`,
  `dismiss(reason:)`. `dismiss(reason:)` writes the completion flag
  and closes the window.

### 8.3 API key write timing

- Step 3 stores the key into Keychain on **Continue** (or "Skip for
  now"). If user pasted but neither tested nor confirmed, the
  Continue still saves the pasted value.
- "Test" button does NOT save; it just calls
  `OpenAICorrectionService` and renders the result.
- If user Esc's during step 3 with a pasted-but-unsaved value, the
  pasted value is **discarded** — Esc = skip = no commit. This is
  conservative; users who panic-Esc shouldn't end up with a bad key
  silently saved.

### 8.4 Toggle write timing

- Step 4 toggles write to `Preferences` **immediately on flip** (auto-
  save matching Settings behavior). Continue / Skip / Done don't
  re-write — they just close the step.

### 8.5 Animation budget

- Step dot fill: 1-frame swap, no transition.
- Modal entrance: standard `NSWindow` makeKeyAndOrderFront — system
  default animation. No custom animation in v2.0.
- Modal exit: instant on Done / Esc.

---

## 9. Open items

1. **Onboarding-Settings copy parity**: §2 step 4 toggle copy MUST
   match SETTINGS-SPEC.md §3.2 toggle copy verbatim. Spec keeps both
   in sync; any change to either should ping the other for parity.
2. **API key acquisition flow**: §2 step 3 mentions
   "platform.openai.com → API Keys → Create new" as guidance. If
   OpenAI changes the path or branding, this copy will rot. Engineer
   to keep an eye and bump in a v2.0.x patch if it changes.
3. **"Replay onboarding" affordance**: §5.2 puts this in Settings →
   About. Confirm with PM that this surface is acceptable; an
   alternative is to not expose replay at all in v2.0 and rely on
   first-launch only. This spec recommends keeping replay because
   v2.1+ feature-discovery will likely route through a similar
   "show me again" surface.
4. **First-launch positioning across multiple displays**: standard
   behavior is the active screen at launch. If the user has a
   multi-monitor setup with no main display configured, default to
   the screen with focus. Engineer-side detail; spec just notes it
   as a non-issue with `NSScreen.main`.

---

## 10. Visual reference handoff

`Onboarding.jsx` (sibling file) renders all 5 steps for both branches
(new + returning) in light + dark mode. Total: 10 step renderings
plus the API-key warning variant of step 5 (= 12 total renderings).

The JSX is the visual reference. SwiftUI translation:
- Modal frame → custom `NSWindow` with no titlebar (use the close
  button native chrome instead).
- Step indicator → `HStack` of `Circle` shapes with conditional fill.
- Cards on step 2 → `RoundedRectangle` with surface tint.
- Toggle rows on step 4 → reuse the same `FeatureRow` component
  built for Settings.jsx (single source of truth).
