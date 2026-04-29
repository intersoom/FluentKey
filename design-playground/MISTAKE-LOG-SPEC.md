# FluentKey — Mistake Log (F3) spec

Companion to `MistakeLog.jsx`. Visual mockup lives there; this file
captures the layout grammar, interaction model, empty / loading / error
states, search behavior, and the hand-off contracts with F1/F2/F3
storage.

Sealed spec. Source-of-truth for the F3 window in v2.0. Overrides any
earlier message thread on Mistake Log layout.

---

## 0. Scope and non-scope

**In scope (v2.0):**
- Window chrome, sidebar + list + detail three-pane layout
- Day-grouped list, source-app affordance, category dots, search field
- Detail pane composition (original / corrected / diff / chips / cached
  F1 explanation / source-app / timestamp / "see this pattern again")
- Empty / loading / error / first-launch states
- Dark mode pass
- Keyboard model (focus order, j/k, ⌘F, ⌘R, ⌫)

**Out of scope here (deferred):**
- F4 Pattern Insights pane → v2.1
- F5 Mastery banner → v2.1
- F6 "What FluentKey learned" Settings panel → covered by Task #17
- F8 SR review → v2.2
- Search algorithm internals (Korean/English fuzzy match) → separate
  follow-on task per PRD §A.1; this spec covers the input affordance
  and result rendering only

---

## 1. Window chrome

### Identity

- Title bar copy: **"Mistake Log"**. Plain, no subtitle.
- Window class: standalone `NSWindow`, not a panel. Closes via standard
  close button. Reopens via menu-bar Edit menu → "Mistake Log" or via
  panel chip click (deep-link, see §6.4).
- Default size: **1100 × 700pt**. Min size: **900 × 560pt**. The min
  is the smallest size where the three-pane layout still reads — below
  that we'd need to collapse a pane, which is out of scope for v2.0.
- Window should remember last-used size + position across launches.
  (Standard `NSWindow.frameAutosaveName`.)
- Single window instance — re-opening while open just brings to front.

### Three-pane grammar

```
┌─────────────────────────────────────────────────────────────────────┐
│  ⌕ Search…                                          [⚙]              │  ← top bar (full width, 44pt)
├──────────────┬──────────────────────────┬───────────────────────────┤
│              │                          │                           │
│   SIDEBAR    │      LIST                │      DETAIL               │
│   240pt      │      flexible (≥320pt)   │      flexible (≥420pt)    │
│              │                          │                           │
│              │                          │                           │
└──────────────┴──────────────────────────┴───────────────────────────┘
```

- Sidebar (left): fixed **240pt** wide, not user-resizable in v2.0.
- List (middle): flexible, with a **minimum 320pt**.
- Detail (right): flexible, with a **minimum 420pt**.
- Pane separators: **0.5pt hairline**, color `rgba(0,0,0,0.08)` light
  / `rgba(255,255,255,0.08)` dark. No drag affordance in v2.0.
- Top bar: **44pt** tall, hosts the search field (full-width, anchored
  left) and a small gear button (anchored right) → opens Settings.
  Top bar spans the entire window width.

### Surface colors (light / dark)

| Surface | Light | Dark |
|---|---|---|
| Window background | `#F2F2F2` | `#1C1C1E` |
| Sidebar | `#ECECEC` (soft inset) | `#1C1C1E` (same as window) |
| List | `#FFFFFF` | `#1C1C1E` |
| Detail | `#FAFAFA` | `#2C2C2E` (slightly raised) |
| Selected list row | `#E5E9F2` | `#2D3340` |

Reasoning: the dark mode collapses sidebar+list into the same surface
because the inset effect that works in light reads as muddy in dark.
Detail pane stays slightly raised in both modes so the content the
user is reading visually distinguishes from the chrome.

---

## 2. Sidebar

The sidebar is for **navigation**, not for filters that compose with
each other. v2.0 keeps it simple: a single active section at any time,
plus the category quick-filters as a sub-list.

### Sections

```
┌─ Sidebar ──────────────────────────┐
│                                    │
│   ▸  All corrections      1,247    │   ← default selected
│      Today                  12     │
│      This week              98     │
│                                    │
│   CATEGORIES                       │   ← section header, 11pt CAPS
│   ●  Grammar              312      │
│   ●  Word choice          287      │
│   ●  Register             142      │
│   ●  Idiom                 88      │
│   ●  Redundancy           104      │
│   ●  Translation artifact 314      │
│                                    │
│   MODE                             │
│   ✨  Polish              1,012    │
│   🌐  Translate            235     │
│                                    │
└────────────────────────────────────┘
```

### Selection model

- **Single-select**: only one row active at a time. Clicking a category
  switches to that category. Clicking "All corrections" clears.
- Sidebar is a **filter**, not a tag composer. v2.0 doesn't support
  "grammar AND polish" multi-select — the search field handles
  freeform composition (see §4).
- Active row visual: filled bar in mode-neutral `#E5E9F2` (light) /
  `#2D3340` (dark), text bumps to primary color, optional lead icon
  becomes saturated.

### Counts

- Counts shown right-aligned, secondary text color, tabular numbers.
- Counts reflect the **current search query** if any. With empty
  search, they show absolute totals.
- Counts update on insert (new accepted correction lands) without
  forcing the active row to change.

### Categories use the chip color tokens

The colored dots beside each category name use the **same hue tokens**
defined in `CHIP-SYSTEM-SPEC.md` §1. This is the single source of
truth for category color across panel + log + future dashboard.

| Category | Light hue | Dark hue |
|---|---|---|
| `grammar` | `#5B7DD6` | `#7E9BE6` |
| `word-choice` | `#C76A4D` | `#E08A6E` |
| `register` | `#9B6FBF` | `#B68DD2` |
| `idiom` | `#3F8E6E` | `#62AB8C` |
| `redundancy` | `#A88A2C` | `#C9A744` |
| `translation-artifact` | `#C45478` | `#DE7896` |

Dot rendering: 8pt circle, hue at 100%, no border. Same swatch as
panel chip-row dots so the user re-uses the visual mapping.

### Day-bucket rows ("Today", "This week")

- Independent of category filter. Always visible.
- "This week" excludes "Today" (doesn't double-count).
- Hidden when the underlying count is zero AND no search active. (No
  point showing "Today: 0" — feels like a malfunction at first glance.)

---

## 3. List pane

### Day-grouped chronological order

```
┌─ List ──────────────────────────────────────────┐
│                                                 │
│   TODAY                                         │   ← sticky header
│   ┌─────────────────────────────────────────┐   │
│   │ 💬  Slack             14:32             │   │
│   │ I want go home now because i am rea…    │   │
│   │ I'm exhausted — heading home.           │   │   ← row
│   │ ●● ✨ casual                            │   │
│   └─────────────────────────────────────────┘   │
│   ┌─────────────────────────────────────────┐   │
│   │ ✉  Mail               09:14             │   │
│   │ ...                                     │   │
│   │ ...                                     │   │
│   │ ●  ✨ formal                            │   │
│   └─────────────────────────────────────────┘   │
│                                                 │
│   YESTERDAY                                     │   ← sticky header
│   ┌─────────────────────────────────────────┐   │
│   │ ...                                     │   │
│   └─────────────────────────────────────────┘   │
│                                                 │
└─────────────────────────────────────────────────┘
```

### Day buckets

Header labels by recency:
- `TODAY`
- `YESTERDAY`
- `THIS WEEK` (Mon–Sun, current week, excluding today/yesterday)
- `LAST WEEK`
- Months back, using the locale-formatted month name (`MARCH 2026`,
  `FEBRUARY 2026`).

Sticky behavior: the current bucket header sticks to the top of the
list pane while scrolling, similar to native macOS Mail. Switches when
the next bucket scrolls into view.

### Row anatomy

| Region | Content | Style |
|---|---|---|
| Top-left | Source-app icon (16pt) + app name | `12pt`, secondary text |
| Top-right | Time (`HH:mm` for today/yesterday, `MMM d` otherwise) | `11pt`, tertiary text, tabular nums |
| Body line 1 | Original (single line, truncate with ellipsis) | `13pt` regular, gray-400 |
| Body line 2 | Corrected (single line, truncate) | `13pt` regular, primary color |
| Bottom-left | Category dots (max 2) + mode glyph + style label | `11pt` |

Row total height: **76pt**. Two-line body means at scan distance the
user sees both original and corrected — the actual learning signal.

Selected row: **left-edge accent bar (3pt wide) in mode tint** + bg
fill `#E5E9F2` light / `#2D3340` dark. Hover (unselected): bg fill at
40% alpha of the selected fill.

### Source-app icon resolution

- Resolved at write-time from the source `bundleId` via macOS's
  `NSWorkspace.shared.icon(forFile:)` once and cached as 32×32 PNG in
  `~/Library/Application Support/FluentKey/app-icons/<bundleid>.png`.
- Fallback when bundle is unknown or resolution fails: a generic
  document glyph + literal bundle id as the secondary "name".
- Icons rounded to match macOS convention (already rounded in the
  resolved icon; no extra mask needed).

### Empty state inside list

When list is empty (after filter or search):
- Centered (vertically and horizontally) within the list pane.
- 13pt secondary text, no illustration in v2.0.
- Copy varies by reason:
  - Sidebar set to a category with 0 entries: "No corrections in
    this category yet."
  - Sidebar set to "Today" with 0 entries: "Nothing yet today —
    open a writing app and let FluentKey help."
  - Search returns 0 entries: "No matches for **"<query>"**." with
    "Clear search" link below.

### List performance contract

The list is virtualized (engineer's concern, but designer-side note
because it constrains the layout): rows are fixed 76pt height,
headers fixed 28pt, so virtualization can compute offsets without
measurement passes. Don't add variable-height rows in v2.0.

---

## 4. Search

### Surface

- Single field, top bar, full-width minus a 16pt right-padding for the
  gear icon.
- Placeholder: "Search corrections" (no quote marks, no examples).
- Clear button (`xmark.circle.fill`) appears inside the field when
  query non-empty.
- Focus on `⌘F`. Esc clears + dismisses focus.

### Behavior

- **Real-time** filtering as the user types — but with a 150ms debounce
  to avoid recomputing on every keystroke. Debounce timing chosen so
  fast typists feel nothing while slow typists see results before
  pausing.
- Search is **case-insensitive** for both Korean and English.
- Match scope: `original`, `corrected`, AND the cached F1 explanation
  text. Reason: the user often remembers the explanation (e.g., "the
  one about articles") more vividly than the sentence itself.
- Match highlighting: yellow background (`#FFE7A4` light / `#5C4A1A`
  dark) at 50% alpha behind the matching substring in the row body
  lines.

### Search algorithm note

Per PRD §A.1, mixed Korean/English fuzzy matching is a separate
follow-on task. v2.0 baseline behavior:
- Substring match across the three text fields (case-insensitive,
  Unicode-normalized NFC).
- For Korean: also match against decomposed Hangul jamo if the user
  is typing partial syllables (e.g., "ㅎㄱ" matches "한국"). This is
  a low-cost win that recall-style search engineering will refine.
- Result ordering: chronological descending (most recent first),
  same as the unfiltered list. **No relevance ranking in v2.0** —
  it's the wrong investment before we have the search-engineering
  work landed.

### Counts during search

When search has a query, all sidebar counts update to reflect "matches
within this section." Active section count appears with a `/` suffix:
e.g., "All corrections 87 / 1,247". This makes it visible that search
is narrowing, not redefining, the universe.

---

## 5. Detail pane

When a row is selected in the list, detail pane updates to show the
full record. When list selection is empty, detail pane shows an empty
state (see §5.5).

### 5.1 Layout

```
┌─ Detail ──────────────────────────────────────────────────┐
│                                                           │
│   💬  Slack                              Today, 14:32     │   ← header
│                                                           │
│   ───────────────────────────────────────────────────     │
│                                                           │
│   ORIGINAL                                                │   ← 11pt CAPS
│   I want go home now because i am really tired            │   ← 14pt
│                                                           │
│   CORRECTED   ✨ POLISH · CASUAL                          │   ← header + chip-row-style
│   I'm exhausted — heading home.   <diff highlighted>      │
│                                                           │
│   CATEGORIES                                              │
│   ● Word choice    ● Redundancy                           │   ← chips (read-only render)
│                                                           │
│   ───────────────────────────────────────────────────     │
│                                                           │
│   ▾ Why this changed                                      │   ← collapsible, default OPEN if cached
│     "exhausted" is a stronger fit than "really tired"…    │
│     "heading home" trims redundancy from "want go home    │
│     now because…"                                         │
│                                                           │
│   ───────────────────────────────────────────────────     │
│                                                           │
│   [ See this pattern again ]   [ Copy ]                   │   ← actions
│                                                           │
└───────────────────────────────────────────────────────────┘
```

### 5.2 Composition rules

Sections in vertical order:
1. **Header**: source-app icon + name on left, full timestamp on right
   (`Today, 14:32` / `Apr 12, 09:14`). 16pt body, 12pt secondary.
2. **Original**: full original sentence, no truncation, soft-wrap as
   needed. Above each section, an 11pt `CAPS` lead-in label.
3. **Corrected**: includes the `mode + style` chip inline next to the
   "CORRECTED" label, using the existing `ModeBadge` style from
   `CorrectionPanel.jsx` plus the preset label as a soft pill. Diff
   highlighting matches `DiffText` from the panel: insertions in mode
   tint, removals strikethrough secondary.
4. **Categories**: chips render in **read-only mode** (no hover/click
   interactivity in detail pane — they are descriptive, not
   navigational). Visually identical to panel chips. If the correction
   has 0 categories (rare: F2 returned empty), the section heading
   hides entirely; do not render an empty CATEGORIES line.
5. **"Why this changed" (cached F1 explanation)**: collapsible. If a
   cached explanation exists, **default open**. If not, default
   collapsed with copy `"No explanations were opened in the panel."`
   and a "Generate one now" link (deferred — kept disabled in v2.0
   because re-generating after-the-fact requires a new lazy fetch on
   detail-pane open. Engineering note in §10).
6. **Actions**: two buttons.
   - Primary: "See this pattern again" → opens a filtered list view
     with the same category set as the current entry. v2.0 = a quick
     way to scan recent same-category corrections; v2.1 will deepen
     this with patterns.
   - Secondary: "Copy" → copies just the corrected sentence to
     clipboard.

### 5.3 Diff highlighting

Detail pane diff matches the panel: insertions in mode tint, removals
strikethrough at gray-400. **Detail pane diff is always shown**
(unlike the panel where streaming-state hides it) — the entry is
already settled by the time it lands in F3.

### 5.4 Read-only chip render

Detail-pane chips render in **read-only mode** per CHIP-SYSTEM-SPEC.md
§4 hover/click rules: cursor `default`, no hover state, no click
target. Categories in detail pane describe the entry; navigation
happens via sidebar.

### 5.5 Empty state (no row selected)

- Centered illustration-free state.
- 13pt secondary text: "Pick a correction to see the details."
- No second line, no CTA. The list itself is the action surface.

### 5.6 Loading state (entry being read)

For v2.0, entries are local (SQLite), so loading is effectively
instant. We don't render a loading state. If a future v2.1 detail
pane needs to fetch (e.g., F4 trend lines), that pane will own its
own loading.

---

## 6. Interaction model

### 6.1 Keyboard

| Key | Action |
|---|---|
| ⌘F | Focus search field |
| ⌘L | Focus list (also clears any field focus) |
| j / ↓ | Move list selection down |
| k / ↑ | Move list selection up |
| ⌘↑ / ⌘↓ | Jump to previous / next day-bucket header |
| ⌫ | Delete selected entry (with confirmation, see §6.3) |
| ⌘C | When list focused: copy corrected text of selected entry |
| Esc | If search focused: clear search; else: dismiss focus to default |
| ⌘W | Close window (standard) |

Tab order: search field → sidebar (cycles through sections) → list →
detail-pane action buttons.

### 6.2 Mouse / trackpad

- Single click on a row: select + populate detail pane.
- Double click on a row: same as single click. (No "open in new
  window" behavior in v2.0; F3 is single-window.)
- Click + drag from list: not supported in v2.0 (would suggest
  reordering or drag-export, neither shipping).
- Two-finger swipe on a row: not supported (we considered swipe-to-
  delete but it conflicts with horizontal text-selection inside the
  truncated body lines on some trackpads).
- **Modifier-click "open in new window"**: explicitly **out of scope
  for v2.0**. CHIP-SYSTEM-SPEC.md §10.3 flagged this as deferred to
  F3 — closing the loop here: F3 is single-window in v2.0 (§1
  identity), so chip ⌘-click and row ⌘-click both behave as plain
  clicks. Multi-window mistake browsing is a v2.1+ consideration if
  user research shows demand; until then the chip click handler does
  not need a modifier flag.

### 6.3 Delete flow

- Trigger: select row + press `⌫`, OR right-click → "Delete entry".
- Confirmation: native `NSAlert` modal: "Delete this correction from
  the Mistake Log? It won't appear in your patterns or future
  insights." Buttons: `Cancel` (default), `Delete` (destructive).
- After confirm: row removed, detail pane returns to empty state,
  selection moves to the next row in the list. Underlying SQLite
  row hard-deleted (no soft-delete in v2.0 — keeps the schema
  simple; user can repopulate by re-correcting).
- No batch delete in v2.0. (Multi-select would change the list
  selection model and isn't worth the complexity for the rare case.)

### 6.4 Deep-link from panel chip

When the user clicks a chip in the panel (see CHIP-SYSTEM-SPEC.md
§4 click behavior), F3 opens with:
- Sidebar pre-selected to the clicked category.
- List scroll position at top (newest first).
- No row pre-selected; detail pane in empty state.

If the F3 window is already open, this **brings it to front** (does
not open a second window) and updates the sidebar selection in place.

### 6.5 Re-correct affordance ("See this pattern again")

The primary detail-pane button. v2.0 behavior:
- Pivots the active sidebar selection to the **category set** of the
  current entry. If the entry has 2 categories, the action picks the
  primary (`category[0]`) — the second category is shown as a hint
  in the action label tooltip but doesn't compose into a multi-filter.
- Scrolls list to top, selects the **second** entry in the resulting
  list (the current one is at index 0; user already has it open).
- This is intentionally lightweight in v2.0; v2.1 F4 will replace this
  with proper "pattern" navigation.

---

## 7. States summary

| State | Trigger | Look |
|---|---|---|
| First launch | log table empty | see §8 |
| Default | log non-empty, default sidebar | sidebar="All corrections", first entry selected |
| Filtered | sidebar non-default | list narrowed; if 0 results, see §3 empty |
| Searching | search non-empty | search results, sidebar counts show match counts |
| Selected | row clicked | detail pane populated |
| Detail empty | list empty / no selection | §5.5 |
| Confirm delete | ⌫ pressed | native NSAlert (§6.3) |
| Loading | DB read in progress | not rendered (operations are <50ms; flicker would be worse than wait) |
| DB error | SQLite open fails | full-window error state, see §9 |

---

## 8. First launch / opt-out states

### 8.1 First launch (F3 enabled, no entries yet)

This happens on first v2 launch after the user opted in to F3 during
onboarding (Task #18) but hasn't yet accepted any correction with
"Replace."

- Window opens normally.
- Sidebar shows all sections with `0` counts (sections still render
  to teach the user the structure).
- List pane: centered hero state.

```
┌─ List ─────────────────────────────────────────────┐
│                                                    │
│           ✦                                        │
│           Your log starts here                     │
│                                                    │
│           Each correction you Replace shows up      │
│           in this list. Open one anytime to see     │
│           why it changed and watch your patterns    │
│           emerge.                                   │
│                                                    │
│           [ Open a writing app ]                   │   ← optional CTA
│                                                    │
└────────────────────────────────────────────────────┘
```

- The "Open a writing app" button is optional; it just calls
  `NSWorkspace.shared.launchApplication("Notes")` as a soft starter.
- Detail pane: shows §5.5 empty state ("Pick a correction…").

### 8.2 F3 disabled (logging off in Settings)

If the user has F3 logging turned off in Settings (per-feature toggle
per PRD §8.4), the Mistake Log window is reachable but shows a
different empty state:

```
┌─ List ─────────────────────────────────────────────┐
│                                                    │
│           Logging is turned off                    │
│                                                    │
│           Turn it on in Settings to start          │
│           building your Mistake Log.               │
│                                                    │
│           [ Open Settings ]                        │
│                                                    │
└────────────────────────────────────────────────────┘
```

- Sidebar is **dimmed at 40% opacity** but still rendered (so the user
  sees what's coming once they enable).
- Search field disabled.

### 8.3 Returning user with retention cap pruning data

When data was pruned (per Settings retention cap), no special UI in
the log window. The trim is silent. Not surfaced because the user
opted into the cap; surfacing it would feel scolding.

---

## 9. Error states

### 9.1 Database open failure

If SQLite refuses to open (file corrupt, disk full, permission denied),
the entire window shows a single error state:

```
┌─ Mistake Log ────────────────────────────────────────┐
│                                                      │
│            ⚠   Couldn't open the Mistake Log         │
│                                                      │
│    The local database can't be read. Your            │
│    corrections are still working in the panel —      │
│    only the log is affected.                         │
│                                                      │
│    [ Retry ]   [ Show in Finder ]                    │
│                                                      │
└──────────────────────────────────────────────────────┘
```

- "Retry" attempts to re-open the connection.
- "Show in Finder" reveals
  `~/Library/Application Support/FluentKey/mistakes.db` so an
  advanced user can manually inspect or move it.
- No "Reset database" button in v2.0 — destructive without recovery,
  better to require the user to do it manually.
- The panel itself stays functional. F3 failure is local to the F3
  window.

### 9.2 Source-app icon resolution failure

Per §3 row anatomy: fallback to a generic document glyph + raw bundle
id. No error visible in UI.

### 9.3 F1 explanation cache missing on detail-pane open

§5.2 #5 covers this: collapse the explanation section with the "no
explanations were opened in the panel" copy. The "Generate one now"
link is **disabled in v2.0** — we discussed re-firing a fetch but it
conflicts with the F1 cache key model (cache key includes
`correctionId` + lazy assumption). v2.1 may unlock this once cache
key handling is generalized.

---

## 10. Engineering integration notes

### 10.1 Where state lives

- Single-window controller `MistakeLogWindowController` owns the
  `MistakeLogViewModel`.
- View model exposes:
  ```swift
  @Published var sidebarSelection: SidebarSection
  @Published var searchQuery: String  // empty string when not searching
  @Published var entries: [CorrectionRecord]  // already-filtered, already-sorted
  @Published var selectedEntry: CorrectionRecord?
  ```
- `entries` recomputes on `(sidebarSelection, searchQuery)` change.
- Search uses GRDB `LIKE %query%` for the v2.0 baseline; v2.1 search
  task replaces with FTS or a recall-tuned matcher.

### 10.2 Database schema (designer-side notes only)

Engineer owns the schema; the **sealed shape lives in PRD §8.1**.
This section describes what the UI assumes is queryable. Concrete
migration is in engineer's hands.

```
corrections
  id              TEXT PRIMARY KEY    // matches F1 correctionId
  original        TEXT NOT NULL
  corrected       TEXT NOT NULL
  mode            TEXT NOT NULL       // "polish" | "translate"
  style           TEXT NOT NULL       // "casual" | "formal" | "concise"
  source_bundle   TEXT                // nullable; resolved app id
  source_name     TEXT                // nullable; resolved display name
  timestamp       INTEGER NOT NULL    // unix epoch ms (sort key)
  explanation_json TEXT               // nullable; per-token cached F1 results
                                      // shape implementation-level

correction_categories
  correction_id   TEXT NOT NULL       // FK → corrections.id
  category        TEXT NOT NULL       // CHECK-constrained to 6-value enum
                                      // (one row per category — many-to-one)
```

Categories live in a **junction table** (PRD §8.1 sealed). On F2
re-fetch (preset/mode change), prior `correction_categories` rows
for the `correction_id` are deleted and replaced atomically within
the same write transaction; the parent `corrections` row is unchanged
(see PRD §8.2).

The UI expects:
- `id` is stable — used for selection persistence across sort changes,
  and shared with F1 cache.
- `timestamp` is the sort key; descending order. (Earlier drafts of
  this spec used `created_at` — same semantics; PRD §8.1 field name
  wins.)
- A correction's category set comes from
  `SELECT category FROM correction_categories WHERE correction_id = ?`;
  ≤6 rows, UI shows ≤2.
- `explanation_json` is opaque to the UI: presence is queried, but
  rendering inside detail pane is delegated to the same component
  used in panel tooltips (so the F1-EXPLANATION-TOOLTIP-SPEC.md tone
  matches detail-pane rendering exactly).

### 10.3 Day-bucket computation

- Compute on the **viewing user's local timezone**, not UTC.
- "Today" boundary = local midnight.
- "This week" = ISO week (Mon–Sun) of the user's locale, but exclude
  today/yesterday from the bucket so they don't double-count.
- Recompute buckets on view (cheap) — don't cache them in the DB.

### 10.4 Window lifecycle

- `MistakeLogWindowController` is a singleton. `openMistakeLog()`
  brings the existing instance to front or creates one if nil.
- Closing the window deallocates only the view; the controller stays
  alive (so re-opening is fast). `applicationShouldTerminate` is the
  only place we tear it down.
- Frame autosave name: `"com.fluentkey.app.mistakeLog.frame"`.

### 10.5 Live updates

When a new accepted correction lands while the window is open:
- The new entry inserts at top of the list with a 200ms fade-in
  highlight (mode tint at 14% alpha, fading to row default).
- Sidebar counts update simultaneously.
- Selection does NOT move — the user's current selection is sacred,
  even if a new entry just landed above it.
- Under `prefers-reduced-motion`, skip the fade — insert instantly.

### 10.6 Local-first contract

No telemetry beyond local UserDefaults counters per PRD §8.6
(`mistakeLogOpens`, `entriesDeleted`). No upload, no analytics, no
cloud sync. This window is a self-contained reader over the local
database.

---

## 11. Accessibility

- All sidebar rows: `role="button"` (single-select navigation), with
  `aria-current="page"` on the active row.
- List rows: `role="listitem"` inside a parent with
  `role="list"`. Selected row carries `aria-selected="true"`.
- Day-bucket headers: `role="heading"` level 2.
- Detail pane sections (`ORIGINAL`, `CORRECTED`, etc.): `role="heading"`
  level 3 on the lead-in label.
- Category dots in sidebar: each has `aria-label` of the category
  name (the dot itself is decorative; the label sits next to it).
- Detail-pane chips: read-only render, `aria-disabled="true"` per
  CHIP-SYSTEM-SPEC.md §10 a11y guidance for read-only mode.
- Search field: `aria-label="Search corrections"`.
- Color contrast: all sidebar selection states verified WCAG AA at
  13pt regular against the active-row backgrounds.
- `prefers-reduced-motion`: list insert fade-in disabled (§10.5);
  no other animations in the window.

---

## 12. Open items for the engineer / PM

1. ~~**F1 cache key cohabitation**: detail-pane "Why this changed"
   reads from the same explanation cache the panel uses. F1 spec §7
   defines key = `(correctionId, token, mode, style)`; F3 detail
   needs the **set of all cached tokens for `correctionId`** to
   render the "what was opened in panel" view. Engineer to confirm
   the cache supports a "list by correctionId prefix" lookup.~~
   **Closed (2026-04-29).** Engineer confirmed a **2-tier cache**:
   panel-lifetime in-memory cache + persistent SQLite
   `explanation_json` column. Detail pane reads from the SQLite
   row directly — no "list by correctionId prefix" lookup needed
   on the in-memory cache. Re-opening a correction whose memory
   cache has been dropped still renders from SQLite.
2. ~~**`explanation_json` schema in DB**: F3 stores per-token cached
   F1 results so re-opening detail pane after correctionId is
   purged from the in-memory F1 cache still renders. Schema TBD;
   suggested shape `{ token: string, position: int, reason: string,
   category: string }[]`. Cohabitates with F1-spec but isn't strictly
   required by F1's runtime model (F1 cache is in-memory + per-
   correction lifetime). Coordinate.~~ **Closed (2026-04-29).**
   Engineer scoped this as implementation-level (not spec-level):
   whether one row holds multiple `(mode, style)` blobs or rows are
   split per-variant is engineer's call. Designer-side: presence of
   `explanation_json` is opaque to UI per §10.2; rendering goes
   through the same component as panel tooltips. No spec text
   change required.
3. **Search algorithm v2.0 baseline → v2.1 fuzzy**: PRD §A.1 split
   the search engineering into a separate task. This spec ships
   with the LIKE-based baseline (§4); the search-engineering task
   replaces the baseline without changing the UI surface. Confirm
   the surface (input affordance + result rendering + sidebar
   counts) is independent enough that the engineering swap is
   contained.
4. **Source-app icon caching policy**: §3 source-app icon resolution
   caches PNGs under
   `~/Library/Application Support/FluentKey/app-icons/`. Cache
   eviction policy (when the app is uninstalled) is open — fall
   back gracefully on missing file, but do we ever actively prune?
   Recommend: no, since icons are <8KB each and the dir is bounded
   by the count of distinct apps the user writes from.

---

## 13. Visual reference handoff

`MistakeLog.jsx` (sibling file) renders:
- States 1–8: empty / first-launch / default / filtered / searching /
  selected / detail-empty / DB error
- Light + dark mode for each
- Window chrome reproduced at 1100×700 in the demo canvas, plus a
  900×560 min-size rendering for sanity checking the small case

The JSX is a sealed visual reference. SwiftUI translation:
- Tailwind colors → SwiftUI `.foregroundStyle` / `.background` with
  the surface tokens from §1.
- Hairline separators → `Divider().background(...)` with explicit
  opacity, since SwiftUI's default divider is too prominent.
- Sticky day-bucket headers → `.scrollTargetBehavior` on the list
  scroll view (macOS 14+; FluentKey's deployment target should
  already be 14+ post-Phase-1).
