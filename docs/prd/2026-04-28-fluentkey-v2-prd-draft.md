# FluentKey v2 — Product Requirements Document (DRAFT)

| | |
|---|---|
| **Owner** | Soomin |
| **Status** | Draft (v0.3.4 — patch: Settings + Onboarding spec x-ref) |
| **Last updated** | 2026-04-29 |
| **Target release** | v2.0 — "FluentKey for Learning" |
| **Related docs** | [v1 PRD](./2026-04-21-fluentkey-prd.md) |

> This document is an evolving draft. Sections previously marked
> **[OPEN]** have been resolved in v0.2 based on the designer (A.1)
> and engineer (A.2) reviews; remaining open items are listed in §10.
> Goal: align on direction and lock v2.0 scope before implementation.

## 1. Vision

FluentKey v1 helps non-native English speakers ship a fluent sentence
without breaking flow. **v2 turns the same act of correcting into an
act of learning.** Every correction the user accepts becomes a data
point about how their English is evolving — what patterns they get
wrong, which they're starting to internalize, and where they should
focus next.

The user does not stop using FluentKey to study. The act of writing,
correcting, and replacing IS the study session. Over time, the product
shifts from *"a tool that fixes my English"* to *"a coach that knows my
English."*

## 2. Why now

After Phase 1 ships (style presets + streaming UX), v1's core promise
is complete: in-place fluent rewriting in any app. Daily-active users
will accumulate dozens of corrections per week. Each correction
already encodes valuable learning signal — what the user wrote vs.
what a native would write — but the v1 product discards that signal
the moment the panel closes.

**The opportunity:** capture the signal, give it back to the user as
a learning loop, and become the only product where *daily writing flow*
and *deliberate language practice* are the same workflow.

## 3. Goals

### User goals

- See **why** a correction was made, not just what changed.
- Recognize **patterns** in their own mistakes (e.g., "I drop articles
  often", "I default to passive voice").
- **Reinforce** corrections so the same mistake stops happening.
- Feel measurable progress — "my English is better now than 30 days
  ago" — without leaving their normal writing apps.

### Product goals

- Convert FluentKey from a **correction tool** into a **personal English
  coach** that uses the user's own writing as curriculum.
- Maintain v1's invisibility principle: learning features are pull, not
  push. No interruptions during writing flow.
- Establish a defensible moat — competitors can call OpenAI, but they
  don't have the user's longitudinal mistake history.

### Non-goals (v2)

- Replacing dedicated language-learning apps (Duolingo, Anki) wholesale.
  FluentKey teaches *what the user actually writes about*, not curricula.
- Speaking / listening practice. v2 is text-only.
- Teacher / coach marketplace, peer review, or social features.
- Gamification beyond simple progress indicators (streaks, leaderboards).
- Cloud account / multi-device sync. v2 stays local-first.

## 4. Target users

### Primary persona — same as v1, deepened

**"Soomin, 6 months into using FluentKey daily"**
- Has accumulated ~500 corrections over 6 months.
- Knows abstractly that her English has improved but can't point to
  what specifically.
- Curious which mistakes she keeps making vs. has internalized.
- Would spend 5 minutes a day on light review if it felt useful, but
  refuses to open a separate app for it.

### New persona — "The deliberate ESL learner"

- Already uses Anki / Grammarly / textbooks alongside daily English.
- Wants their actual real-world writing to feed their study material.
- Comfortable spending 10–15 min/day on review.
- May pay for a learning-focused upgrade.

### Who this is NOT for

- Beginners (A1–A2). FluentKey assumes the user can write something
  imperfect — they need to be writing in English in the first place.
- Users who have already stopped using FluentKey daily. v2 features
  amplify a habit; they don't create one.

## 5. Success metrics

### Leading indicators (week 1–4 post-launch)

| Metric | Target | How measured |
|---|---|---|
| % of corrections that get an explanation viewed | ≥ 30 % | local counter |
| Mistake Log opens / week (per active user) | ≥ 3 | local counter |
| Practice Mode sessions / week | ≥ 1 | local counter |

### Lagging indicators (month 1–3)

| Metric | Target | How measured |
|---|---|---|
| Repeat-mistake rate (same pattern within 14 days) trending down | -20 % over 60 days | mistake category counts over time |
| Daily invocations stable or up | ≥ v2 first-14-day baseline | UserDefaults counter (recorded from v2 first launch) |
| User-reported "I learned something" (in 1-tap survey) | ≥ 40 % positive | optional in-panel survey |

### Anti-metrics (signals to roll back)

- Daily invocations *down* >10 % vs. v2 first-14-day baseline →
  learning UI is cluttering the core flow. (v1 has no persisted
  invocation counter, so the baseline is established post-v2-upgrade
  rather than retroactively from v1 data.)
- Mistake Log opened once and never again → not delivering value.
- User disables history in Settings → privacy concerns are real.

## 6. Feature scope

Features are organized into three releases (v2.0, v2.1, v2.2). Each
release should ship something usable on its own.

---

### v2.0 — Learning Loop MVP

The minimum set that lets a user (a) understand a correction, (b) see
their patterns, and (c) come back to review.

#### F1. Inline explanations (lazy fetch)

When the panel shows a corrected sentence, the user can request a
"why" for each non-trivial diff token — one sentence, plain English.

- Example: "added **'to'** — verb 'want' takes a to-infinitive."
- **UI: click/focus toggle** on a small inline marker beside changes.
  Hover is rejected — floating panel hover state is unstable (focus
  loss dismisses panel). Tooltip expands inline below the diff line;
  panel width stays at 460pt.
- **Fetch model: lazy on click.** A short, dedicated structured-output
  call (`{token, reason, category}`) fires only when the user opens
  the explanation. Result is cached on the correction record (see F3)
  so re-opening costs nothing.
- **Why lazy:** primary-call latency was the dominant v1 risk and
  Phase 1's streaming UX must not regress. Bundling explanations into
  the main call adds ~300 ms and forces a partial-JSON parser (the
  `corrected` field would be inside an incomplete JSON envelope while
  streaming). Both costs avoided by making the explanation its own
  small request.

#### F2. Mistake categorization (parallel aux call)

Every correction is auto-tagged with up to 6 categories:

- `grammar` (subject-verb, tense, articles)
- `word-choice` (wrong word, awkward collocation)
- `register` (too formal/casual for context)
- `idiom` (non-native phrasing)
- `redundancy` (wordy, repetitive)
- `translation-artifact` (Korean→English specific)

**UI:** at most 2 categories shown on the panel as a small chip row
below the diff, max 2, dot-separated (`·`). Clicking a chip deep-links
into the Mistake Log filtered by that category. The full set is stored
on the correction record. See `design-playground/CHIP-SYSTEM-SPEC.md`
for chip tokens, surface placement, timing, and a11y.

**Re-fetch on preset / mode change:** when the user re-runs the
correction with a different preset or mode (re-streaming), F2 fires a
fresh categorization call. Reason: rewrites can shift the category
mix (e.g. `concise` removes a `redundancy` issue, `formal` introduces
`register`). Stale chips would mislead. Stream lifecycle gates the
chip row identically to F1 markers — see chip-spec §3 and
`F1-EXPLANATION-TOOLTIP-SPEC.md` §5 for the unified invariant.

**Implementation: parallel aux call.** The main correction stays a
plain string with streaming (Phase 1's UX preserved). At trigger
time, FluentKey fires a second short structured-output call in
parallel — input = same selection + chosen mode/style, output =
`{categories: [enum], …}`. Result joins the panel state when both
finish. Latency budget +200–400 ms for the chip row only; the
corrected text appears at the same speed as today.

Classification is done **LLM-side** — heuristic client classification
breaks on Korean→English (translation-artifact) cases.

#### F3. Mistake Log (local, opt-in, accepted-only)

Every **accepted** correction (Replace clicked) is stored locally
with: original, corrected, mode, style, categories, source-app bundle
id, timestamp, and a cached F1 explanation when generated.

- **Scope: accepted-only.** Storing rejected suggestions blurs the
  meaning of an entry — was it user error or a bad model suggestion?
  Accepted-only keeps the log a clean record of "things I learned."
- **Opt-in at first launch of v2.** Per-feature, not a single master
  toggle (see §8.4).
- **Storage:** SQLite via GRDB at
  `~/Library/Application Support/FluentKey/mistakes.db`.
- **Access UI:** dedicated **Mistake Log window** (Apple-Mail-style),
  ~1100×700pt:
  - Left sidebar: search, category filters, mode/style filter
  - Main pane: chronological list grouped by day-headers
    (Today / Yesterday / This week / …)
  - Each row shows the source-app icon + name (resolved from bundle
    id) — critical for memory ("the Slack one I did")
  - Detail pane (right or below): original / corrected / diff /
    categories / explanation (cached F1) / source-app / timestamp /
    "see this pattern again" action
  - See `design-playground/MISTAKE-LOG-SPEC.md` for layout, states,
    and interaction model.
- **Search:** mixed Korean / English content + recall-style fuzzy
  matching needed. Substring search insufficient. Search design is a
  follow-on task — v2.0 ships with a basic indexed search and
  upgrades incrementally.
- **Retention:** keep forever by default; user-configurable cap
  (Off / 90 days / 1 year) in Settings. Manual "Clear all data"
  always available.
- No cloud sync, no upload, no analytics. Same privacy story as v1's
  API key.

---

### v2.1 — Pattern Insight

Once data accumulates, surface patterns the user can act on.

#### F4. Pattern dashboard

A small "Insights" pane in the Mistake Log window:

- "Your top 3 mistake categories this month: word-choice (42%),
  articles (28%), register (15%)"
- "You've made the same mistake 4× — 'discuss about'. Always drop
  'about'."
- Trend lines per category (last 30 / 90 days).

#### F5. Mastery tracking

When a category's frequency drops sustainably, surface it as a "win":

- "Article mistakes are down 60 % over the last 30 days. Nice."
- Lightweight, non-gamified — no streaks, no XP.
- **Surface UI:** non-intrusive banner inside the Mistake Log window
  on open. No push, no system notification.

**Statistical gate (required before render):** at least **30
instances per category** within the comparison window AND a **95% CI
on the rate change** that excludes zero. Wins that fail the gate stay
silent. This is the single biggest credibility lever — a false
"you're improving" message destroys trust on first occurrence.

#### F6. Personal pattern memory (correction time)

When generating a correction, pass a brief summary of the user's most
frequent recent mistakes into the system prompt. The model becomes
more aggressive about catching the user's specific weak spots.

- Example prompt addition: "This user frequently drops articles before
  abstract nouns. Be vigilant."
- Pure quality lift at correction time — invisible during normal flow.
- **Visible surface in Settings: "What FluentKey learned about your
  English."** A panel listing the inferred patterns currently being
  injected, each editable / removable by the user. Anki-leech-card
  analogue. Without this, F6 is a black box that violates §7
  "transparency over magic."

---

### v2.2 — Active practice

Move the user from passive (accept corrections) to active (try first,
then check).

#### F7. Practice Mode

A dedicated mode for deliberate practice. **Not** hosted in the
floating panel — different input model and different surface area.

- **Surface: dedicated window** (separate from both panel and Mistake
  Log) launched via menu-bar item or its own hotkey.
- User selects a Korean sentence and triggers Practice Mode. Window
  shows the source sentence and a textarea: "Your turn. Type the
  English."
- User types their attempt. FluentKey returns:
  - **3-tier diff coloring** of the user's answer: green = exact
    match with the canonical translation, **yellow = different but
    valid** ("also good"), red = clear error. The yellow tier is
    non-negotiable — most Korean sentences have multiple valid
    translations and a binary diff would punish acceptable variants.
  - The canonical answer for reference.
- Optionally: insert the user's own attempt (with red→canonical fixes
  applied) back into the source app, so practice doesn't break flow.

#### F8. Spaced repetition review

Daily review pulls 5–10 cards from the Mistake Log. **High-risk
feature** — directly tests whether v2 is repositioning as a learning
tool. Ship behavior must default to invisible, with the user finding
it intentionally.

- **Surface: dedicated window + dedicated hotkey** (not the panel,
  not the menu bar's primary action).
- **Notifications: default OFF, hidden in Settings** (not an opt-in
  prompt at launch). No system push by default.
- Format: cloze deletion (fill in the blank) using the corrected
  sentence. Algorithm: SuperMemo 2 baseline (1d → 3d → 7d → 21d with
  ease-factor adjustment). ~100 lines.
- Data: `review_state` table joined to `corrections`.

**Identity gate:** F8 is the feature that most concretely changes
FluentKey's identity. Ship before §10.1 ("learn vs. fix" identity)
is decided and retrofit cost is significant. Decision must precede
v2.2 implementation start.

#### F9. (Removed) — folded into Phase 1 preset axis

The original F9 ("multiple suggestions, Tab to cycle") conflicts with
v1's "one decisive answer" UX. Instead, the new axis (literal /
natural) becomes an **additional preset row** layered on top of
Phase 1's Casual / Formal / Concise — same interaction model the user
already learned. This avoids decision fatigue and keeps the panel UI
consistent.

## 7. UX principles for v2

These extend v1's principles:

- **"Fix" remains primary, "learn" is the moat.** v1's correction
  flow does not get heavier in v2. Mistake Log accumulates in the
  background; learning surfaces appear only when the user
  intentionally opens them. Any v2 feature that makes daily
  corrections feel slower or busier is wrong.
- **Learning is pull, never push.** Nothing about learning interrupts
  the correction flow. Explanations are optional taps. Insights are a
  separate window. Practice is its own mode.
- **Transparency over magic.** When FluentKey makes a claim ("you're
  improving on articles" / "your common patterns"), the underlying
  data and the inferred patterns are one click away — and editable.
- **Local-first, always.** No cloud features in v2. Mistake Log lives
  on the user's machine and only theirs. Provider for corrections is
  swappable; learning data is not held hostage to that choice.
- **Respect existing v1 latency.** Phase 1's streaming UX must not
  regress. F1 explanations and F2 categorization must not slow the
  primary correction (lazy / parallel respectively).
- **Accepted-only as learning signal.** The Mistake Log records what
  the user accepted, not everything the model proposed. Rejected
  suggestions are noise for learning purposes.

## 8. Technical considerations

### 8.1 Storage — GRDB.swift (Pierlis)

**Decision:** GRDB over raw SQLite. Reasons:
- Swift 6 strict-concurrency: `DatabaseQueue` / `DatabasePool` are
  `Sendable`, integrate cleanly with `await` flows. Raw `sqlite3_*`
  C API requires manual main-actor isolation and Sendable annotations.
- Migrations: `DatabaseMigrator` handles v2.0 → v2.1 schema changes
  (e.g. adding `review_state`) via a versioned chain — not a
  hand-rolled `PRAGMA user_version` ladder.
- Codable record mapping: `corrections` row maps directly to a
  `CorrectionRecord: Codable, FetchableRecord, PersistableRecord`.
- Cost: one SPM dependency (~600 KB). v1 has zero SPM deps; v2 is
  the natural place to set the dependency policy.

**File:** `~/Library/Application Support/FluentKey/mistakes.db`.

**Schema (v2.0):**
- `corrections(id, timestamp, original, corrected, mode, style,
  source_app NULLABLE, explanation_json NULLABLE)`
- `correction_categories(correction_id, category)` — `category`
  constrained by `CHECK` to the 6-value enum string set
- (v2.2) `review_state(correction_id, next_due_at, ease_factor,
  interval_days, last_reviewed_at)`

**Indexes (v2.0, required):**
- `corrections(timestamp DESC)` — Mistake Log timeline scroll
- `correction_categories(category, correction_id)` — pattern
  dashboard `GROUP BY category`

**WAL safety:** call `PRAGMA wal_checkpoint(TRUNCATE)` on app quit
(via `DatabasePool.checkpoint()` in `applicationWillTerminate`) so
Time Machine backups don't lose `mistakes.db-wal`. `applicationWillTerminate`
runs only on graceful shutdown — crashes or force-quits skip the
checkpoint, but SQLite/GRDB auto-replay the WAL on next launch
(standard SQLite recovery), so no data is lost; only the Time Machine
edge case applies.

### 8.2 LLM contract

**Primary correction call:** unchanged from Phase 1 — `stream: true`
returning **plain text**. Phase 1's streaming UX is a hard constraint
and partial-JSON parsing in the streaming path is rejected
(complexity + UX regression).

**F1 explanations (lazy):** separate request, `response_format:
{type: "json_schema", json_schema: {strict: true, ...}}`, fired only
on user click on a diff token. Schema (strict, all keys `required`,
`additionalProperties: false`):
```json
{
  "token": "to",
  "kind": "added",          // enum: added | removed | changed
  "reason": "verb 'want' takes a to-infinitive",
  "category": "grammar"     // enum: 6 categories
}
```
Result is cached on the parent `corrections` row (`explanation_json`).

F1 lazy fetch follows the same failure-mode philosophy as F2:
scoped, silent, retriable, no scary UI. F1 wall-clock timeout is set
independently from main, at the same fraction (~50 % of main; e.g.
main 20 s → F1 ~8 s). See `F1-EXPLANATION-TOOLTIP-SPEC.md` §6 for the
parity contract.

**F2 categorization (parallel aux call):** fired in parallel with the
primary correction at trigger time. Same structured-output endpoint,
short prompt, output schema:
```json
{ "categories": ["grammar", "word-choice"] }
```
Joins panel state when both calls complete. Latency budget +200–400 ms
for chip render only; corrected text streams at Phase 1 speed.

**Model selection (F1 + F2):** both auxiliary calls use the
primary-correction model — default `gpt-4o-mini`
(`Preferences.defaultModel` from v1). The category enum is small (6
values) and explanation output is short (~30 tokens), so `mini`
satisfies the latency budget at lower cost than `4o`. Provider
swaps respect the user's primary-correction model choice — the aux
calls never diverge.

**Schema strictness:** OpenAI `strict: true` rejects schema-violating
output without retry. All enums fixed (kind 3, category 6); all keys
required; `additionalProperties: false`. Empirical pass rate ~100% on
this shape.

**F2 failure / timeout matrix (parallel-call edge cases):**
- *F2 only fails:* main correction renders normally; chip row stays
  empty (graceful degradation — no error UI for missing chips).
- *Main only fails:* panel enters `failed` state; in-flight F2 result
  is discarded.
- *Both fail:* panel enters `failed` state.
- *Main succeeds, F2 still in-flight at EOS:* main correction renders;
  chip row fades in when F2 completes, **bounded by a panel visual
  deadline of 300 ms post-EOS** (chip-spec §3). Late results past the
  deadline are dropped from the panel UI but may still persist to the
  Mistake Log row. Fade-in animation timing is a §10.8 designer
  decision (visual feel only — the deadline itself is sealed).
- *F2 timeout:* set independently from main, at ~50 % of main's
  wall-clock timeout (e.g. main 20 s → F2 10 s). Prevents the chip
  row from hanging indefinitely if F2 stalls after main returns.
  Treated as "F2 only fails" above when the timer fires.

The two F2 deadlines are intentionally separate: the wall-clock
timeout bounds the HTTP request; the panel visual deadline bounds
when chips can still appear without disrupting the user's reading.

**Re-fetch on preset / mode change:** F2 re-fires alongside the main
correction when the user changes preset or mode mid-result. Stream
lifecycle gates F2 the same as F1 markers — see §6 F2 and chip-spec
§3 for the unified invariant.

On F2 re-fetch, the prior `correction_categories` rows for the
`correction_id` are deleted and replaced atomically within the same
write transaction; the parent `corrections` row is unchanged.

### 8.3 Multi-provider strategy

- **v2.0:** OpenAI only — first-party `response_format` strict mode.
- **v2.0 abstraction:** structured-output calls live behind a
  `StructuredCorrectionService` protocol so providers can be swapped
  without touching the core flow. ~3 days to add Anthropic later.
- **v2.1+:** Anthropic via `tool_use` (structured output achievable
  through tool definitions; partial streaming via tool input chunks).
  Schema strictness is weaker than OpenAI; protocol can paper over.
- **OSS / Ollama / local:** non-goal for v2 — schema enforcement is
  too unstable. Revisit in v3.
- **Lock-in surface:** Mistake Log is local SQLite — the heavy data
  is not held by the provider. Switching corrections backend leaves
  history intact.

### 8.4 Per-feature toggles

Replaces v0.1's master toggle. `Preferences` keys:
```swift
var explanationsEnabled: Bool       // F1
var categorizationEnabled: Bool     // F2
var mistakeLogEnabled: Bool         // F3
var patternMemoryEnabled: Bool      // F6
var practiceModeEnabled: Bool       // F7
var spacedRepetitionEnabled: Bool   // F8
```

Each feature gates its read site with a single guard. Settings UI is
two sections: **Logging** (F2, F3) and **Learning features** (F1, F6,
F7, F8).

**Dependency graph (UI must enforce):**
- F4, F5, F6, F8 require F3 — without the Mistake Log there is
  nothing to learn from. When F3 is off, dependents are
  auto-disabled and grayed out with tooltip ("Enable Mistake Log
  first").
- F1 is standalone — works without F3 (no caching, just no-op on
  storage).

See `design-playground/SETTINGS-SPEC.md` for the Settings window
layout, the "Logging" / "Learning features" grouping, the per-feature
disabled-state copy, and the "What FluentKey learned" panel surface.

### 8.5 Privacy
- API calls still go directly to the chosen provider; no FluentKey
  backend.
- Mistake Log is local. Document this clearly in onboarding.
- "Clear all data" in Settings is always available regardless of
  toggle state.

The v2.0 first-launch onboarding flow (window, step sequence, copy,
opt-in placement) is sealed in
`design-playground/ONBOARDING-SPEC.md`.

### 8.6 Backwards compatibility
- v2 must not break v1 users who don't enable any learning feature.
  Default state of all v2 toggles = OFF.
- **Baseline capture:** v1 does not persist an invocation counter
  (`Preferences` keys are `hotkey` / `model` / `lastStyle` only —
  see `Sources/Storage/Preferences.swift`), so retroactive backfill
  is impossible. Instead, v2.0 begins recording daily invocations
  on first launch and the first 14 days establish the fixed baseline
  for the §5 anti-metric ("invocations down >10%"). The metric is
  blind during this 14-day window.

## 9. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Adding learning UI clutters the panel and slows the core flow | v1 users churn | Keep panel minimal; learning features open separate windows; F1 lazy / F2 parallel |
| Privacy concerns about logging everything the user writes | Trust loss | Opt-in (per-feature), local-only, accepted-only, transparent "Clear all data" |
| LLM-generated explanations are wrong / contradictory | Erodes credibility | Show explanations as "why we suggest this," not "the rule" |
| Mistake categorization is inconsistent across calls | Pattern data is noisy | LLM-side classification with fixed 6-value enum, strict schema, retry on first miss |
| F5 false-positive "win" surfaces destroys trust | Single bad message ends feature | Statistical gate: ≥30 instances + 95% CI required before render |
| Spaced repetition becomes "yet another study app to skip" | Feature dies | Default OFF, no notifications, separate window — pull-only |
| Cost increase from structured output / longer prompts | Per-user cost up | F1 lazy (cost only when user clicks); F2 minimal-prompt aux call; cap tokens |
| **OpenAI structured-output spec change** | v2 corrections temporarily broken | Weekly integration test asserting schema validity; provider abstraction softens lock-in |
| **SQLite WAL file not backed up by Time Machine** | Data partial-loss on restore | `wal_checkpoint(TRUNCATE)` on graceful quit; crash recovery covered by GRDB auto-replay (standard SQLite behavior) |
| **F2 aux call hangs after main returns** | Chip row never appears | Independent F2 timeout (~50 % of main timeout); timeout treated as graceful F2 failure (main-only success) |
| F8 ships before identity decision (§10.1) | Brand confusion + retrofit cost | F8 implementation gated on identity decision |

## 10. Open questions for the team

Resolved in v0.2:
- ~~F1 latency (lazy fetch on click)~~
- ~~F2 client vs LLM (LLM-side, parallel call)~~
- ~~Mistake Log scope (accepted-only)~~
- ~~F4 noisy signal (statistical gate)~~
- ~~F6 transparency ("What FluentKey learned" Settings panel)~~
- ~~F7 valid-translation problem (3-tier diff coloring)~~
- ~~F8 default behavior (default OFF, no notifications, hidden)~~
- ~~F9 conflict (folded into preset axis)~~
- ~~Master toggle (replaced by per-feature toggles)~~
- ~~Multi-provider lock-in (StructuredCorrectionService abstraction;
  Mistake Log is local)~~
- ~~Storage layer (GRDB)~~
- ~~Retention (configurable: forever / 1y / 90d, default forever)~~

Still open:

1. **§10.1 — Learning identity vs. correction identity.** Does
   FluentKey's marketing remain "fix my English" with learning as a
   moat, or does v2 reposition as "learn while you write"? **Gates
   F8 implementation start** (see §9 risk).
2. **§10.2 — Pricing model.** v2 features modestly increase per-user
   cost (lazy F1 + parallel F2). Stay bring-your-own-key, or
   introduce a managed-key subscription?
3. **§10.5 — Cross-device sync.** Explicit non-goal in v2, but a
   real friction point for users on multiple Macs. Defer to v3, or
   add an opt-in iCloud-only sync of `mistakes.db`?
4. **§10.7 — Practice Mode entry point.** Decided "dedicated
   window," but still: separate hotkey, menu-bar item, or both?
5. ~~**§10.8 — F1 + F2 alignment session.**~~ **Closed in v0.3.2.**
   Original 4-item agenda fully resolved through three sealed specs
   (`PHASE1-SPEC.md`, `CHIP-SYSTEM-SPEC.md` v1.1,
   `F1-EXPLANATION-TOOLTIP-SPEC.md` v1.1) and a designer-engineer
   mini-sync. Fade-in animation values sealed in chip-spec §3 ("F2
   EOS or 120 ms after main stream EOS, whichever later, 120 ms
   ease-out fade; reduced-motion: instant"). No joint session needed.

## 11. Phasing summary

| Phase | Features | Gate to start phase | "If we only ship this, what does the user get?" |
|---|---|---|---|
| **v2.0** | F1, F2, F3 | Phase 1 stable + 2-week dogfood | "I understand each correction and can see my mistake history." |
| **v2.1** | F4, F5, F6 | v2.0 + 4-week dogfood + design sign-off | "I can see how my English is changing over time." |
| **v2.2** | F7, F8 (F9 absorbed into preset axis) | v2.1 metrics + §10.1 identity decision | "I can actively practice, not just react." |

Each phase boundary is gated on **both** the prior phase's leading
metrics AND a design sign-off. v2.1 only starts if v2.0 produces
enough engagement to make insights meaningful; v2.2 only starts after
the identity question is answered.

Each phase is gated on learning from the previous one. v2.1 only makes
sense if v2.0 produces enough data; v2.2 only makes sense if users
engage with v2.1.

## 12. Next steps

1. **User decisions on remaining open questions** (§10.1 identity,
   §10.2 pricing, §10.5 sync, §10.7 Practice Mode entry).
2. **Lock v2.0 scope** based on those decisions. F8 stays gated on
   §10.1.
3. ~~F1/F2 alignment session~~ — closed in v0.3.2; values sealed in
   chip-spec §3 and F1 spec.
4. **Open the v2.0 design sprint:** designer's six follow-on tasks
   (Mistake Log wireframe, F1 tooltip, category chip system, Settings
   redesign, F4 empty/sparse states, v2 onboarding flow).
5. **Schedule v2.0 implementation** after Phase 1 dogfood completes
   and the design sprint produces the Mistake Log window spec.

---

## Appendix A — Review log

### A.1. Designer review (2026-04-28)

**Verdict:** v2.0 (F1 / F2 / F3) viable. v2.1 needs careful design
gating. v2.2 has identity-level conflicts with v1 UX principles.

**v2.0 — accepted with refinements**

- **F1 inline explanations:**
  - Use **click/focus toggle**, not hover. Floating panel hover state
    is unstable (focus loss dismisses the panel).
  - Inline expand below the diff line; do not widen the panel beyond
    460pt.
  - **Decision on latency [§10 OPEN]:** lazy fetch on hover/click via
    a separate short LLM call. +300ms to the primary correction is too
    expensive given v1's latency promise.
- **F2 categorization:**
  - Show **max 2 categories** per correction in the panel
    (dot-separated, below the diff). Don't render all 6.
  - **LLM-side classification** (not client) — Korean→English cases
    break heuristics.
  - Category chips clickable → deep-link into Mistake Log filtered
    view.
- **F3 Mistake Log window:**
  - Pattern: **single window, left sidebar (Apple Mail layout)**.
    Sidebar = filter / search / category. Right pane = correction list
    + detail.
  - Suggested size: ~1100×700pt.
  - Day-grouping headers (Today / Yesterday / This week …) for scan
    efficiency at scale.
  - **Source-app affordance:** show app icon + name from bundle id on
    each entry. Critical for memory ("the Slack one I did").
  - Detail pane: original / corrected / diff / categories / explanation
    (cached F1) / source-app / timestamp / "see this pattern again."
  - **Search needs care:** mixed Korean/English content + recall-style
    fuzzy matching. Substring search is insufficient. **Split into a
    separate design task.**
- **Opt-in flow:** PRD §8.4 "single master toggle" is too coarse.
  **Per-feature toggles** (e.g., F1 on, F3 off) reflect real
  preferences.

**v2.1 — viability concerns**

- **F4 dashboard:** new users see empty state for ~30 corrections (~1
  week). **Empty state design is critical** — show progress (e.g.,
  "12/30 corrections until insights unlock").
- **F5 mastery tracking:** statistical soundness is the actual risk,
  not UI. Recommend **min sample (≥30 instances per category) + 95% CI
  gate** before showing a "win." Otherwise trust collapses on a single
  false positive. UI surface = non-intrusive banner inside Mistake
  Log; no push.
- **F6 personal pattern memory:** invisible at correction time, but
  PRD's [OPEN] is right — surface "What FluentKey learned about your
  English" in Settings, editable. Anki-leech-card analogue.

**v2.2 — identity-level concerns**

- **F7 Practice Mode:** floating panel can't host this — different
  input model. **Separate window** recommended (or panel mode-switch
  to textarea). **"Multiple valid translations"** [§10 OPEN]: must
  use **3-tier diff coloring** (green = exact, yellow = "also good,"
  red = clear error) or users misread valid variants as wrong.
- **F8 spaced repetition:** highest-risk feature. Directly conflicts
  with v1's "in-app, invisible" identity. If shipped, must be
  **separate window + separate hotkey + notifications default OFF,
  hidden in Settings** (not opt-in prompted). **Tied to §10.1 identity
  decision — ship before deciding and retrofit cost is large.**
- **F9 multiple suggestions:** PRD already flags conflict with v1's
  "decisive answer" UX, then proposes shipping it anyway. **Reframe:
  drop F9 as standalone; treat the new axis (literal/natural) as an
  additional preset row** layered on top of Phase 1's
  Casual/Formal/Concise. Lower decision-fatigue cost.

**Cross-cutting design recommendations**

1. **Phase gating:** ship v2.0 → 4-week dogfood → decide v2.1 scope.
   Bind each phase boundary to a design sign-off, not just metrics.
2. **§10.3 storage scope:** **accepted-only**. Including rejected
   suggestions blurs the meaning of an entry (was it user error or
   model error?) and harms learning clarity.
3. **§10.1 identity:** **"fix" remains primary, "learn" is the moat.**
   v1 users will churn if the panel feels heavier post-v2. Mistake
   Log accumulates in the background; learning surfaces only on
   intentional open.
4. **Dark mode:** v1 panel inherits system materials cleanly, but the
   Mistake Log window is its own surface. v2.0 needs a dedicated
   dark-mode pass.

**Follow-on design tasks (proposed for v2.0 sprint)**

- Mistake Log window — wireframes + interaction spec (F3)
- Inline explanation tooltip — toggle UX, lazy-fetch loading state
  (F1)
- Category chip system — color/icon/a11y (F2)
- Settings redesign — per-feature toggles + "What FluentKey learned"
- Empty / sparse state design (F4 dashboard new-user)
- v2 onboarding flow — first-launch modal

### A.2. Engineer review (2026-04-28)

**Verdict:** v2.0 (F1+F2+F3) technically viable. SQLite + structured
output both validated areas, but **streaming + structured output
together** and **per-feature toggles** were underestimated in v0.1.
§10.6 (multi-provider) accumulates lock-in if deferred past v2.1.

**Storage — GRDB.swift recommended (adopted in §8.1):**
- Swift 6 strict concurrency: `DatabaseQueue` / `DatabasePool` are
  `Sendable`. Raw `sqlite3_*` requires manual main-actor isolation
  and Sendable annotations.
- Migrations: `DatabaseMigrator` handles versioned schema changes
  (e.g. adding `review_state` for v2.2). Raw approach needs a
  hand-rolled `PRAGMA user_version` ladder.
- Codable record mapping: native `FetchableRecord` /
  `PersistableRecord` is much cleaner for the `categories` array
  case.
- Cost: 1 SPM dep, ~600 KB. v1 has zero SPM deps — adopting GRDB
  sets the v2 dep policy.
- **Schema notes (incorporated):** `source_app` nullable; required
  indexes on `corrections(timestamp DESC)` and
  `correction_categories(category, correction_id)`; `category`
  enforced by `CHECK`.

**LLM contract — biggest v0.1 risk (resolved in §8.2):**
- OpenAI `response_format` strict + `stream: true` is supported (GA
  since 2024-08), **but** SSE deltas are partial JSON strings —
  `JSONDecoder.decode()` cannot run mid-stream. Either build an
  incremental JSON parser or parse only after EOS.
- v1's streaming UX value was "partial corrected text flowing." If
  v2 buries `corrected` inside a JSON envelope, we'd need a partial
  JSON parser to incrementally extract just the `corrected` value.
  That parser is a real cost and a real risk.
- **Recommendation (adopted):** primary correction stays plain-text
  streaming (Phase 1 unchanged). F1 explanations are **lazy fetch on
  click** with a separate short structured call. Avoids partial JSON
  parsing entirely; users only pay for explanations they look at.
- F2 categorization needs to appear at panel-ready time per
  designer A.1. **Adopted:** parallel detached structured aux call
  alongside the primary correction. Latency budget +200–400ms for
  chip render only; main UX latency unchanged.
- Schema strictness: `additionalProperties: false`, all keys
  `required`, `kind` and `category` as fixed enums. Empirical pass
  rate ~100% on this shape.

**§8.4 master toggle → per-feature toggles (adopted):**
- Implementation cost is low (~5 boolean keys + 1-line guards).
- The real cost is the dependency graph: F4, F5, F6, F8 are
  meaningless without F3. UI needs auto-disable + "enable F3 first"
  tooltip — added to §8.4.
- F1 is standalone (no F3 dependency).
- Settings UI splits into "Logging" (F2, F3) and "Learning features"
  (F1, F6, F7, F8). Already in designer's follow-on list, no extra
  cost.

**§10.6 multi-provider — soft answer (adopted in §8.3):**
- v2.0 OpenAI only; first-party `response_format` simplifies launch.
- **Extract `StructuredCorrectionService` protocol from day one** so
  Anthropic (~3 days work) can plug in at v2.1+.
- Mistake Log is local SQLite — heavy data not held by provider.
  Provider switch leaves history intact.
- Anthropic supported via `tool_use` (schema strictness weaker, but
  protocol can paper over). Mistral / Ollama / OSS unstable for
  schema enforcement → non-goal for v2, revisit v3.

**F8 (SR) implementation cost (~2 weeks):**
- SuperMemo 2 algorithm: ~100 lines.
- `review_state` table + `next_due_at` index.
- Dedicated `NSWindowController` + SwiftUI window.
- `UNUserNotificationCenter` — silent fallback if user denies
  permission.
- **UX cost > implementation cost.** Identity decision (§10.1) gates
  shipping (added to §9 risks).

**Additions to §9 risks (incorporated):**
- OpenAI `response_format` spec change → schema-validity weekly test.
- SQLite WAL not in Time Machine backup → `wal_checkpoint(TRUNCATE)`
  on app quit.

**§5 baseline note (incorporated in §8.6):**
- Anti-metric "daily invocations down >10%" needs a captured baseline.
  v1 does not persist an invocation counter, so retroactive backfill
  is not possible — v2.0 records invocations from first launch and
  the first 14 days establish the fixed comparison point. The metric
  is blind during the 14-day baseline window.
  *(Corrected in v0.3 — earlier draft mistakenly assumed v1
  UserDefaults already contained an invocation counter.)*

**Open trade-off raised:** lazy F1 vs. panel-render F2 differ in
their fetch model (lazy on click vs. parallel at trigger). This is
intentional but worth a designer + engineer alignment session before
implementation. Captured as new open question §10.8.

### A.3. PM revisions log

**v0.3.4 (this revision, 2026-04-29):** registered the sealed
Settings (#17) and Onboarding (#18) specs, completing the v2.0
design backlog.
- **§8.4 Settings cross-reference.** Added one-line link to
  `design-playground/SETTINGS-SPEC.md` (Settings window layout,
  Logging / Learning features grouping, per-feature disabled-state
  copy, "What FluentKey learned" panel surface).
- **§8.5 Onboarding cross-reference.** Added one-line link to
  `design-playground/ONBOARDING-SPEC.md` (first-launch flow, step
  sequence, opt-in placement). Anchored at §8.5 because the v2.0
  PRD body has no dedicated onboarding section — Privacy already
  references onboarding for the local-storage disclosure, so the
  spec link sits naturally there.
- Out-of-band spec patches noted: F1 spec §11 added F1-04
  (`CorrectionContext(mode, style)` typed-key option per engineer);
  Mistake Log spec §6.2 closed chip / row modifier-click as plain
  click (v2.0 single-window policy; chip-spec §10.3 deferred item
  resolved). No PRD impact.
- **§8.2 F2 storage on re-fetch (one-line clarification).** Added a
  sentence to the "Re-fetch on preset / mode change" paragraph
  spelling out that prior `correction_categories` rows for the
  `correction_id` are deleted and replaced atomically within the
  same write transaction; the parent `corrections` row is unchanged.
  Disambiguates against an early engineer comment that read like a
  column-overwrite model — confirmed by engineer to be a misstatement;
  PRD §8.1 junction-table schema is the sealed shape. Implementation
  reader now sees the atomic-replace contract without re-deriving it.
- **Mistake Log spec §10.2 schema realignment** (designer-side
  follow-on, no PRD body change): designer patched §10.2 from a
  `corrections.categories TEXT // JSON-encoded` shape to PRD §8.1's
  sealed `correction_categories(correction_id, category)` junction
  table. Atomic-replace cross-ref to PRD §8.2 added; field name
  `created_at` → `timestamp` aligned (with a "same semantics"
  carry-over note for future readers); `explanation_json` rephrased
  as implementation-level. Restores PRD ↔ Mistake-Log-spec
  consistency. Caught by designer after the §8.2 clarification went
  in. Logged out-of-band per the established pattern.
v2.0 design backlog now: 4 of 5 sealed (#14 chip system, #15 F1
tooltip, #16 Mistake Log, #17 Settings, #18 Onboarding); #13 AppIcon
v2 awaits user A/B pick. PRD ↔ 5-spec tree fully aligned.

**v0.3.3 (2026-04-29):** registered the sealed F3
Mistake Log spec.
- **§6 F3 Access UI cross-reference.** Added one-line link to
  `design-playground/MISTAKE-LOG-SPEC.md` (750-line spec covering
  three-pane layout, day-grouping, source-app affordance, detail
  pane composition, empty/loading/error states, dark mode, keyboard
  model). Layout details now SOT in spec; PRD body keeps design
  intent.
- Verified PRD §6 F3 search ↔ spec §4 baseline-vs-fuzzy split
  consistent (PRD already names search as a follow-on task).
- Verified PRD §8.4 per-feature toggles ↔ spec §8.2 (logging-off
  state) + §11 (sidebar dimmed) consistent.
No scope changes; no open questions opened or closed at PRD level.
Spec §12 has two designer-side open items (F1 cache prefix lookup,
`explanation_json` schema) — both engineer-facing; PRD update
deferred until those resolve.

**v0.3.2 (2026-04-29):** integrated three sealed
design specs and one designer decision from the v2.0 design sprint.
- **§6 F2 chip row.** Reworded "small dot-separated row" to "small
  chip row, max 2, dot-separated (`·`)" with cross-reference to
  `design-playground/CHIP-SYSTEM-SPEC.md` as the SOT for chip tokens
  / placement / timing / a11y. PRD body now states design intent;
  implementation detail lives in chip-spec.
- **§6 F2 + §8.2 re-fetch on preset / mode change.** Added: F2
  re-fires when the user changes preset or mode mid-result, since
  rewrites can shift the category mix (concise removes redundancy,
  formal introduces register, etc.). Stream lifecycle gates F2 the
  same as F1 markers; ViewModel models pending vs ready chips
  distinctly. Closes the open item raised by engineer in chip
  timing sync.
- **§8.2 F2 visual deadline.** Added: F2 results must arrive within
  300 ms post-EOS to render on the panel; later results may persist
  to the Mistake Log row but are dropped from panel UI. The visual
  deadline (300 ms) is distinct from the F2 wall-clock timeout
  (~50 % of main); both are intentional and serve different goals.
- **§10.8 closed.** Original alignment-session agenda (4 items)
  fully resolved through three sealed specs (`PHASE1-SPEC.md`,
  `CHIP-SYSTEM-SPEC.md` v1.1, `F1-EXPLANATION-TOOLTIP-SPEC.md` v1.1)
  and a designer-engineer mini-sync. Fade-in animation values are
  sealed in chip-spec §3 ("F2 EOS or 120 ms after main stream EOS,
  whichever later, 120 ms ease-out; reduced-motion: instant"). §12
  next-steps item 3 stricken.
- **§8.2 F1 failure-mode parity.** Added cross-reference to
  `F1-EXPLANATION-TOOLTIP-SPEC.md` §6: F1 lazy fetch follows the
  same scoped/silent/retriable failure-mode contract as F2, with
  its own wall-clock timeout (~50 % of main, same fraction as F2).
  Sourced from F1 spec v1.1 boost (designer added §6 "Failure-mode
  parity with F2" subsection and §3 "Marker vs F2 chip —
  discrimination" table answering §10.8 item #2 in spec form).
No scope changes; no open questions opened; one open item closed
(F2 re-fetch on preset/mode change).

**v0.3.1 (2026-04-29):** patched two technical
clarifications surfaced in engineer follow-up review of v0.3.
- **§8.1 WAL crash-path.** v0.3 said "checkpoint on app quit" but
  did not address what happens on crash / force-quit, when
  `applicationWillTerminate` does not fire. Added a note: SQLite/GRDB
  auto-replay the WAL on next launch (standard recovery), so no data
  is lost. Only the Time Machine edge case (the v0.2 risk row) needs
  the graceful checkpoint. Risk row in §9 also clarified.
- **§8.2 F2 failure / timeout matrix.** v0.3 specified F2 latency
  budget but not what happens when F2 fails or stalls after main
  returns. Added an explicit matrix (F2-only fail / main-only fail /
  both-fail / main-success-F2-in-flight / F2-timeout) plus a F2
  timeout policy at ~50 % of main timeout. Fade-in timing for the
  in-flight case stays a §10.8 alignment-session item. Risk row
  added to §9.
No scope changes; no open questions opened or closed.

**v0.3 (2026-04-29):** corrected two factual gaps
caught during engineering pre-implementation review of v0.2.
- **§5 / §8.6 baseline.** v0.2 claimed v1 → v2 upgrade auto-captures
  a 14-day baseline from existing UserDefaults. Verifying against
  `Sources/Storage/Preferences.swift` showed v1 only persists
  `hotkey` / `model` / `lastStyle`; no invocation counter exists.
  Rewrote the baseline mechanism: v2.0 records invocations from
  first launch and the first 14 days establish the fixed baseline.
  The anti-metric is blind during the 14-day window. Updated §5
  anti-metrics row, §8.6, and the §A.2 baseline note accordingly.
- **§8.2 model selection.** v0.2 left F1/F2 aux-call model
  unspecified. Adopted `Preferences.defaultModel` (`gpt-4o-mini`)
  as the default for both aux calls — the small category enum and
  short explanation output stay within latency budget at lower cost
  than `4o`.
No scope changes; no open questions opened or closed.

**v0.2 (2026-04-28):** integrated A.1 (designer) and A.2
(engineer) reviews into the main PRD body. Resolved 12 OPEN items
listed in §10. Remaining open: identity (§10.1), pricing (§10.2),
sync (§10.5), Practice Mode entry (§10.7), F1/F2 alignment session
(§10.8). Phasing now uses explicit gates (Phase 1 stable + dogfood +
design sign-off + identity decision) instead of pure feature
checklist.
