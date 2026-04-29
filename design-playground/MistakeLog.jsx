// FluentKey MistakeLog — React/Tailwind mirror of the F3 macOS window.
//
// Companion to MISTAKE-LOG-SPEC.md (sealed). This file is the visual
// reference. SwiftUI engineer ports the layout into NSWindow + SwiftUI
// using the surface / hue tokens defined in that spec.
//
// How to use with claude.ai:
//   1. Copy this file's contents.
//   2. Paste into a new conversation on https://claude.ai and ask Claude
//      to render it as an artifact. The default canvas will show the
//      8 states arranged for comparison; toggle dark mode in the demo
//      controls to verify the dark surface tokens.
//
// States rendered side-by-side (light + dark for each):
//   1. Default          — sidebar=All, first row selected, detail full
//   2. Filtered         — sidebar=Word choice, list narrowed
//   3. Searching        — query active, match highlights, count suffix
//   4. Detail empty     — list focused, no row selected
//   5. First launch     — table empty, hero state
//   6. Logging off      — F3 disabled in Settings
//   7. DB error         — full-window error state
//   8. Min size (900x560) sanity render
//
// Tokens used:
//   - Mode tints from CorrectionPanel.jsx (polish lavender, translate teal)
//   - Category hues from ChipSystem.jsx (6 hues, light + dark variants)
//   - Surface palette from MISTAKE-LOG-SPEC.md §1
//
// One-token assumption: this file does not redefine tokens — it imports
// them locally as constants for the demo canvas. The spec is the source
// of truth.
//
// Token format for a CorrectionRecord (matches db schema in spec §10.2):
//   {
//     id, original, corrected, tokens (diff), mode, style,
//     categories: ["grammar", ...],   // ≤ 6
//     sourceBundle, sourceName, sourceIcon (emoji shim for demo),
//     createdAt: Date,
//     explanation: { token, reason }[] | null
//   }

import React from "react";

// === Tokens ===

const MODE_TINT = {
  polish: "rgb(107 141 235)",      // #6B8DEB
  translate: "rgb(51 168 158)",    // #33A89E
};

const CATEGORIES = {
  grammar:                { label: "Grammar",              hueLight: "#5B7DD6", hueDark: "#7E9BE6" },
  "word-choice":          { label: "Word choice",          hueLight: "#C76A4D", hueDark: "#E08A6E" },
  register:               { label: "Register",             hueLight: "#9B6FBF", hueDark: "#B68DD2" },
  idiom:                  { label: "Idiom",                hueLight: "#3F8E6E", hueDark: "#62AB8C" },
  redundancy:             { label: "Redundancy",           hueLight: "#A88A2C", hueDark: "#C9A744" },
  "translation-artifact": { label: "Translation artifact", hueLight: "#C45478", hueDark: "#DE7896" },
};

const SURFACE = {
  light: {
    window: "#F2F2F2",
    sidebar: "#ECECEC",
    list: "#FFFFFF",
    detail: "#FAFAFA",
    selectedRow: "#E5E9F2",
    hairline: "rgba(0,0,0,0.08)",
    text: "#1c1c1e",
    textSecondary: "#6b7280",
    textTertiary: "#9ca3af",
  },
  dark: {
    window: "#1C1C1E",
    sidebar: "#1C1C1E",
    list: "#1C1C1E",
    detail: "#2C2C2E",
    selectedRow: "#2D3340",
    hairline: "rgba(255,255,255,0.08)",
    text: "#F2F2F7",
    textSecondary: "#a1a1aa",
    textTertiary: "#71717a",
  },
};

// === Demo data ===

const SAMPLE_RECORDS = [
  {
    id: "c-001",
    original: "I want go home now because i am really tired",
    corrected: "I'm exhausted — heading home.",
    tokens: [
      { kind: "removed", text: "I want go home now because i am " },
      { kind: "inserted", text: "I'm exhausted — heading " },
      { kind: "equal", text: "home" },
      { kind: "removed", text: " really tired" },
      { kind: "inserted", text: "." },
    ],
    mode: "polish",
    style: "casual",
    categories: ["word-choice", "redundancy"],
    sourceBundle: "com.tinyspeck.slackmacgap",
    sourceName: "Slack",
    sourceIcon: "💬",
    createdAt: { day: "Today", time: "14:32", full: "Today, 14:32" },
    explanation: [
      { token: "I'm exhausted", reason: "\"exhausted\" is a stronger fit than \"really tired\" — concise, idiomatic for casual chat." },
      { token: "heading home", reason: "Trims redundancy from \"want go home now because…\" to a single direct phrase." },
    ],
  },
  {
    id: "c-002",
    original: "I will be appreciate if you could send me the document",
    corrected: "I would appreciate it if you could send me the document.",
    tokens: [
      { kind: "equal", text: "I " },
      { kind: "removed", text: "will be " },
      { kind: "inserted", text: "would " },
      { kind: "equal", text: "appreciate " },
      { kind: "inserted", text: "it " },
      { kind: "equal", text: "if you could send me the document" },
      { kind: "inserted", text: "." },
    ],
    mode: "polish",
    style: "formal",
    categories: ["grammar"],
    sourceBundle: "com.apple.mail",
    sourceName: "Mail",
    sourceIcon: "✉️",
    createdAt: { day: "Today", time: "09:14", full: "Today, 09:14" },
    explanation: null,
  },
  {
    id: "c-003",
    original: "Lets discuss about the proposal in the meeting",
    corrected: "Let's discuss the proposal in the meeting.",
    tokens: [
      { kind: "removed", text: "Lets " },
      { kind: "inserted", text: "Let's " },
      { kind: "equal", text: "discuss " },
      { kind: "removed", text: "about " },
      { kind: "equal", text: "the proposal in the meeting" },
      { kind: "inserted", text: "." },
    ],
    mode: "polish",
    style: "casual",
    categories: ["grammar", "idiom"],
    sourceBundle: "notion.id",
    sourceName: "Notion",
    sourceIcon: "📝",
    createdAt: { day: "Yesterday", time: "16:48", full: "Yesterday, 16:48" },
    explanation: null,
  },
  {
    id: "c-004",
    original: "오늘 회의 너무 길었어요",
    corrected: "Today's meeting ran way too long.",
    tokens: [
      { kind: "inserted", text: "Today's meeting ran way too long." },
    ],
    mode: "translate",
    style: "casual",
    categories: ["translation-artifact"],
    sourceBundle: "com.tinyspeck.slackmacgap",
    sourceName: "Slack",
    sourceIcon: "💬",
    createdAt: { day: "Yesterday", time: "11:02", full: "Yesterday, 11:02" },
    explanation: null,
  },
  {
    id: "c-005",
    original: "The user that has been reported the issue is from marketing team",
    corrected: "The user who reported the issue is from the marketing team.",
    tokens: [
      { kind: "equal", text: "The user " },
      { kind: "removed", text: "that has been " },
      { kind: "inserted", text: "who " },
      { kind: "equal", text: "reported the issue is from " },
      { kind: "inserted", text: "the " },
      { kind: "equal", text: "marketing team" },
      { kind: "inserted", text: "." },
    ],
    mode: "polish",
    style: "formal",
    categories: ["grammar", "register"],
    sourceBundle: "com.linear.linear",
    sourceName: "Linear",
    sourceIcon: "📐",
    createdAt: { day: "This week", time: "Mon", full: "Apr 27, 10:21" },
    explanation: null,
  },
];

const SIDEBAR = {
  collections: [
    { id: "all", label: "All corrections", count: 1247, icon: null },
    { id: "today", label: "Today", count: 12, icon: null },
    { id: "this-week", label: "This week", count: 98, icon: null },
  ],
  categoryCounts: {
    grammar: 312,
    "word-choice": 287,
    register: 142,
    idiom: 88,
    redundancy: 104,
    "translation-artifact": 314,
  },
  modeCounts: {
    polish: 1012,
    translate: 235,
  },
};

// === Atoms ===

function CategoryDot({ id, theme }) {
  const hue = theme === "dark" ? CATEGORIES[id].hueDark : CATEGORIES[id].hueLight;
  return (
    <span
      aria-hidden="true"
      className="inline-block h-2 w-2 rounded-full"
      style={{ backgroundColor: hue }}
    />
  );
}

function CategoryChip({ id, theme, readOnly = true }) {
  const c = CATEGORIES[id];
  const hue = theme === "dark" ? c.hueDark : c.hueLight;
  return (
    <span
      role="status"
      aria-disabled={readOnly ? "true" : undefined}
      className="inline-flex items-center gap-1 rounded-full px-2 py-[2px] text-[11px] font-semibold"
      style={{
        color: hue,
        backgroundColor: `${hue}24`,    // ~14% alpha
        boxShadow: `inset 0 0 0 0.5px ${hue}38`,  // ~22% alpha
        cursor: readOnly ? "default" : "pointer",
      }}
    >
      <span
        aria-hidden="true"
        className="inline-block h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: hue }}
      />
      {c.label}
    </span>
  );
}

function ModeBadge({ mode, theme }) {
  const label = mode === "translate" ? "TRANSLATE" : "POLISH";
  const icon = mode === "translate" ? "🌐" : "✨";
  const tint = MODE_TINT[mode];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wider"
      style={{
        color: tint,
        backgroundColor: tint.replace("rgb", "rgba").replace(")", " / 0.14)"),
        boxShadow: `inset 0 0 0 0.5px ${tint.replace("rgb", "rgba").replace(")", " / 0.18)")}`,
      }}
    >
      <span className="text-[10px]">{icon}</span>
      {label}
    </span>
  );
}

function StylePill({ style, theme }) {
  return (
    <span
      className="inline-flex items-center rounded-full px-2 py-[2px] text-[10px] font-semibold uppercase tracking-wider"
      style={{
        color: theme === "dark" ? "#a1a1aa" : "#6b7280",
        backgroundColor: theme === "dark" ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)",
      }}
    >
      {style}
    </span>
  );
}

function DiffText({ tokens, mode, theme }) {
  const tint = MODE_TINT[mode];
  return (
    <p
      className="text-[14px] leading-[1.6]"
      style={{ color: SURFACE[theme].text }}
    >
      {tokens.map((t, i) => {
        if (t.kind === "equal") return <span key={i}>{t.text}</span>;
        if (t.kind === "inserted")
          return (
            <span key={i} className="font-semibold" style={{ color: tint }}>
              {t.text}
            </span>
          );
        if (t.kind === "removed")
          return (
            <span
              key={i}
              className="line-through"
              style={{ color: theme === "dark" ? "#71717a" : "#9ca3af" }}
            >
              {t.text}
            </span>
          );
        return null;
      })}
    </p>
  );
}

// One-line text with optional <mark> highlights for search match.
function HighlightedLine({ text, query, className, style }) {
  if (!query) return <p className={className} style={style}>{text}</p>;
  const lower = text.toLowerCase();
  const q = query.toLowerCase();
  const parts = [];
  let cursor = 0;
  let idx = lower.indexOf(q, cursor);
  while (idx !== -1) {
    if (idx > cursor) parts.push({ text: text.slice(cursor, idx), match: false });
    parts.push({ text: text.slice(idx, idx + q.length), match: true });
    cursor = idx + q.length;
    idx = lower.indexOf(q, cursor);
  }
  if (cursor < text.length) parts.push({ text: text.slice(cursor), match: false });
  return (
    <p className={className} style={style}>
      {parts.map((p, i) =>
        p.match ? (
          <mark
            key={i}
            style={{
              backgroundColor: "rgba(255, 213, 79, 0.5)",
              color: "inherit",
              padding: 0,
            }}
          >
            {p.text}
          </mark>
        ) : (
          <span key={i}>{p.text}</span>
        )
      )}
    </p>
  );
}

// === Window chrome ===

function WindowFrame({ width = 1100, height = 700, theme = "light", children, label }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-[11px] font-medium uppercase tracking-wider"
        style={{ color: theme === "dark" ? "#a1a1aa" : "#6b7280" }}>
        {label}
      </span>
      <div
        className="overflow-hidden rounded-[10px]"
        style={{
          width,
          height,
          boxShadow: theme === "dark"
            ? "0 18px 40px rgba(0,0,0,0.55), inset 0 0 0 0.5px rgba(255,255,255,0.08)"
            : "0 16px 36px rgba(0,0,0,0.18), inset 0 0 0 0.5px rgba(0,0,0,0.08)",
          backgroundColor: SURFACE[theme].window,
        }}
      >
        {/* Title bar (traffic lights stub) */}
        <div
          className="flex h-[28px] items-center gap-2 px-3"
          style={{
            backgroundColor: theme === "dark" ? "#28282A" : "#E8E8E8",
            borderBottom: `0.5px solid ${SURFACE[theme].hairline}`,
          }}
        >
          <span className="h-3 w-3 rounded-full" style={{ backgroundColor: "#FF5F57" }} />
          <span className="h-3 w-3 rounded-full" style={{ backgroundColor: "#FEBC2E" }} />
          <span className="h-3 w-3 rounded-full" style={{ backgroundColor: "#28C840" }} />
          <span
            className="ml-3 text-[12px] font-semibold"
            style={{ color: theme === "dark" ? "#a1a1aa" : "#6b7280" }}
          >
            Mistake Log
          </span>
        </div>
        {children}
      </div>
    </div>
  );
}

function TopBar({ theme, query = "", onQueryChange = () => {} }) {
  return (
    <div
      className="flex h-[44px] items-center gap-3 px-4"
      style={{
        backgroundColor: SURFACE[theme].window,
        borderBottom: `0.5px solid ${SURFACE[theme].hairline}`,
      }}
    >
      <div
        className="flex flex-1 items-center gap-2 rounded-[6px] px-2.5 py-[5px]"
        style={{
          backgroundColor: theme === "dark" ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.05)",
        }}
      >
        <SearchGlyph theme={theme} />
        <input
          type="text"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Search corrections"
          className="flex-1 bg-transparent text-[13px] outline-none"
          style={{ color: SURFACE[theme].text }}
        />
        {query && (
          <button
            type="button"
            onClick={() => onQueryChange("")}
            className="text-[11px]"
            style={{ color: SURFACE[theme].textSecondary }}
          >
            ✕
          </button>
        )}
      </div>
      <button
        type="button"
        className="flex h-7 w-7 items-center justify-center rounded-[6px] text-[14px]"
        style={{
          color: SURFACE[theme].textSecondary,
          backgroundColor: "transparent",
        }}
        aria-label="Settings"
      >
        ⚙
      </button>
    </div>
  );
}

function SearchGlyph({ theme }) {
  return (
    <svg
      width="13" height="13" viewBox="0 0 16 16"
      fill="none" stroke={SURFACE[theme].textSecondary}
      strokeWidth="1.5" strokeLinecap="round"
    >
      <circle cx="7" cy="7" r="5" />
      <path d="M11 11 L14 14" />
    </svg>
  );
}

// === Sidebar ===

function Sidebar({ theme, activeId = "all", onSelect = () => {}, dimmed = false, query = "" }) {
  const totalsSuffix = query ? " /" : "";
  return (
    <aside
      className="flex flex-col gap-1 px-2 py-3"
      style={{
        width: 240,
        backgroundColor: SURFACE[theme].sidebar,
        borderRight: `0.5px solid ${SURFACE[theme].hairline}`,
        opacity: dimmed ? 0.4 : 1,
        pointerEvents: dimmed ? "none" : undefined,
      }}
    >
      {SIDEBAR.collections.map((c) => (
        <SidebarRow
          key={c.id}
          theme={theme}
          label={c.label}
          count={c.count}
          countSuffix={totalsSuffix}
          active={activeId === c.id}
          onClick={() => onSelect(c.id)}
        />
      ))}

      <SectionHeader theme={theme}>Categories</SectionHeader>
      {Object.keys(CATEGORIES).map((id) => (
        <SidebarRow
          key={id}
          theme={theme}
          leadDot={<CategoryDot id={id} theme={theme} />}
          label={CATEGORIES[id].label}
          count={SIDEBAR.categoryCounts[id]}
          countSuffix={totalsSuffix}
          active={activeId === `cat:${id}`}
          onClick={() => onSelect(`cat:${id}`)}
        />
      ))}

      <SectionHeader theme={theme}>Mode</SectionHeader>
      <SidebarRow
        theme={theme}
        leadGlyph="✨"
        label="Polish"
        count={SIDEBAR.modeCounts.polish}
        countSuffix={totalsSuffix}
        active={activeId === "mode:polish"}
        onClick={() => onSelect("mode:polish")}
      />
      <SidebarRow
        theme={theme}
        leadGlyph="🌐"
        label="Translate"
        count={SIDEBAR.modeCounts.translate}
        countSuffix={totalsSuffix}
        active={activeId === "mode:translate"}
        onClick={() => onSelect("mode:translate")}
      />
    </aside>
  );
}

function SectionHeader({ children, theme }) {
  return (
    <div
      className="mt-4 px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider"
      style={{ color: SURFACE[theme].textTertiary }}
    >
      {children}
    </div>
  );
}

function SidebarRow({ theme, label, count, countSuffix = "", active, onClick, leadDot = null, leadGlyph = null }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className="flex items-center gap-2 rounded-[6px] px-2 py-[5px] text-left text-[13px]"
      style={{
        backgroundColor: active ? SURFACE[theme].selectedRow : "transparent",
        color: active ? SURFACE[theme].text : SURFACE[theme].textSecondary,
      }}
    >
      {leadDot && <span className="flex w-3 items-center justify-center">{leadDot}</span>}
      {leadGlyph && <span className="flex w-3 items-center justify-center text-[11px]">{leadGlyph}</span>}
      {!leadDot && !leadGlyph && <span className="w-3" />}
      <span className="flex-1 truncate">{label}</span>
      <span
        className="text-[11px] tabular-nums"
        style={{ color: SURFACE[theme].textTertiary }}
      >
        {count.toLocaleString()}{countSuffix}
      </span>
    </button>
  );
}

// === List pane ===

function ListPane({ theme, records, selectedId = null, onSelect = () => {}, query = "" }) {
  // Group by createdAt.day in entry order.
  const buckets = [];
  let current = null;
  for (const r of records) {
    if (!current || current.day !== r.createdAt.day) {
      current = { day: r.createdAt.day, items: [] };
      buckets.push(current);
    }
    current.items.push(r);
  }
  return (
    <div
      className="flex min-w-0 flex-1 flex-col overflow-y-auto"
      style={{ backgroundColor: SURFACE[theme].list }}
    >
      {buckets.map((b) => (
        <div key={b.day}>
          <div
            className="sticky top-0 z-10 px-4 py-1.5 text-[10px] font-semibold uppercase tracking-wider backdrop-blur-md"
            style={{
              color: SURFACE[theme].textSecondary,
              backgroundColor: theme === "dark"
                ? "rgba(28,28,30,0.85)"
                : "rgba(255,255,255,0.85)",
              borderBottom: `0.5px solid ${SURFACE[theme].hairline}`,
            }}
          >
            {b.day}
          </div>
          {b.items.map((r) => (
            <ListRow
              key={r.id}
              theme={theme}
              record={r}
              selected={selectedId === r.id}
              onClick={() => onSelect(r.id)}
              query={query}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

function ListRow({ theme, record, selected, onClick, query }) {
  const tint = MODE_TINT[record.mode];
  return (
    <button
      type="button"
      onClick={onClick}
      aria-selected={selected ? "true" : undefined}
      className="relative flex w-full flex-col gap-1 px-4 py-3 text-left"
      style={{
        height: 76,
        backgroundColor: selected ? SURFACE[theme].selectedRow : "transparent",
        borderBottom: `0.5px solid ${SURFACE[theme].hairline}`,
      }}
    >
      {selected && (
        <span
          aria-hidden="true"
          className="absolute left-0 top-0 h-full w-[3px]"
          style={{ backgroundColor: tint }}
        />
      )}
      <div className="flex items-center justify-between">
        <span
          className="flex items-center gap-1.5 text-[12px]"
          style={{ color: SURFACE[theme].textSecondary }}
        >
          <span className="text-[14px]">{record.sourceIcon}</span>
          {record.sourceName}
        </span>
        <span
          className="text-[11px] tabular-nums"
          style={{ color: SURFACE[theme].textTertiary }}
        >
          {record.createdAt.time}
        </span>
      </div>
      <HighlightedLine
        text={record.original}
        query={query}
        className="truncate text-[13px]"
        style={{ color: SURFACE[theme].textTertiary }}
      />
      <HighlightedLine
        text={record.corrected}
        query={query}
        className="truncate text-[13px]"
        style={{ color: SURFACE[theme].text }}
      />
      <div className="flex items-center gap-2">
        <span className="flex items-center gap-1">
          {record.categories.slice(0, 2).map((c) => (
            <CategoryDot key={c} id={c} theme={theme} />
          ))}
        </span>
        <span
          className="text-[11px]"
          style={{ color: SURFACE[theme].textTertiary }}
        >
          {record.mode === "translate" ? "🌐" : "✨"} {record.style}
        </span>
      </div>
    </button>
  );
}

// === Detail pane ===

function DetailPane({ theme, record }) {
  if (!record) {
    return (
      <div
        className="flex min-w-0 flex-1 items-center justify-center"
        style={{ backgroundColor: SURFACE[theme].detail }}
      >
        <p
          className="text-[13px]"
          style={{ color: SURFACE[theme].textSecondary }}
        >
          Pick a correction to see the details.
        </p>
      </div>
    );
  }

  const tint = MODE_TINT[record.mode];
  const hasExplanation = record.explanation && record.explanation.length > 0;

  return (
    <div
      className="flex min-w-0 flex-1 flex-col gap-5 overflow-y-auto px-7 py-6"
      style={{ backgroundColor: SURFACE[theme].detail }}
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <span
          className="flex items-center gap-2 text-[14px] font-semibold"
          style={{ color: SURFACE[theme].text }}
        >
          <span className="text-[18px]">{record.sourceIcon}</span>
          {record.sourceName}
        </span>
        <span
          className="text-[12px] tabular-nums"
          style={{ color: SURFACE[theme].textSecondary }}
        >
          {record.createdAt.full}
        </span>
      </div>

      <Hairline theme={theme} />

      {/* Original */}
      <Section theme={theme} label="Original">
        <p
          className="text-[14px] leading-[1.55]"
          style={{ color: SURFACE[theme].text }}
        >
          {record.original}
        </p>
      </Section>

      {/* Corrected */}
      <Section
        theme={theme}
        label="Corrected"
        rightSlot={
          <span className="flex items-center gap-1.5">
            <ModeBadge mode={record.mode} theme={theme} />
            <StylePill style={record.style} theme={theme} />
          </span>
        }
      >
        <DiffText tokens={record.tokens} mode={record.mode} theme={theme} />
      </Section>

      {/* Categories */}
      {record.categories.length > 0 && (
        <Section theme={theme} label="Categories">
          <div className="flex flex-wrap items-center gap-1.5">
            {record.categories.map((c) => (
              <CategoryChip key={c} id={c} theme={theme} readOnly />
            ))}
          </div>
        </Section>
      )}

      <Hairline theme={theme} />

      {/* Why this changed */}
      <Disclosure
        theme={theme}
        title="Why this changed"
        defaultOpen={hasExplanation}
        emptyHint={!hasExplanation}
      >
        {hasExplanation ? (
          <ul className="flex flex-col gap-2.5">
            {record.explanation.map((e, i) => (
              <li
                key={i}
                className="flex flex-col gap-0.5 text-[13px] leading-[1.5]"
              >
                <span
                  className="text-[12px] font-semibold"
                  style={{ color: tint }}
                >
                  {e.token}
                </span>
                <span style={{ color: SURFACE[theme].textSecondary }}>
                  {e.reason}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p
            className="text-[12px]"
            style={{ color: SURFACE[theme].textTertiary }}
          >
            No explanations were opened in the panel.
          </p>
        )}
      </Disclosure>

      <Hairline theme={theme} />

      {/* Actions */}
      <div className="flex justify-end gap-2">
        <DetailButton theme={theme}>Copy</DetailButton>
        <DetailButton theme={theme} variant="primary" tint={tint}>
          See this pattern again
        </DetailButton>
      </div>
    </div>
  );
}

function Section({ theme, label, rightSlot, children }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span
          className="text-[10px] font-semibold uppercase tracking-wider"
          style={{ color: SURFACE[theme].textSecondary }}
        >
          {label}
        </span>
        {rightSlot}
      </div>
      {children}
    </div>
  );
}

function Disclosure({ theme, title, defaultOpen, emptyHint, children }) {
  const [open, setOpen] = React.useState(defaultOpen);
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 text-left"
      >
        <span
          className="text-[11px]"
          style={{ color: SURFACE[theme].textSecondary }}
        >
          {open ? "▾" : "▸"}
        </span>
        <span
          className="text-[13px] font-semibold"
          style={{ color: SURFACE[theme].text }}
        >
          {title}
        </span>
      </button>
      {open && <div className="pl-5">{children}</div>}
    </div>
  );
}

function Hairline({ theme }) {
  return (
    <div
      className="h-px w-full"
      style={{ backgroundColor: SURFACE[theme].hairline }}
    />
  );
}

function DetailButton({ children, variant = "secondary", tint, theme }) {
  if (variant === "primary") {
    return (
      <button
        type="button"
        className="rounded-[6px] px-3 py-1.5 text-[13px] font-medium text-white"
        style={{ backgroundColor: tint }}
      >
        {children}
      </button>
    );
  }
  return (
    <button
      type="button"
      className="rounded-[6px] px-3 py-1.5 text-[13px] font-medium"
      style={{
        color: SURFACE[theme].text,
        backgroundColor: theme === "dark" ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.05)",
      }}
    >
      {children}
    </button>
  );
}

// === Empty / error states ===

function ListPaneEmpty({ theme, kind, query }) {
  let title = "Your log starts here";
  let body = "Each correction you Replace shows up in this list. Open one anytime to see why it changed and watch your patterns emerge.";
  let cta = "Open a writing app";

  if (kind === "filtered-zero") {
    title = "No corrections in this category yet.";
    body = "";
    cta = null;
  } else if (kind === "search-zero") {
    title = `No matches for "${query}".`;
    body = "";
    cta = "Clear search";
  } else if (kind === "today-zero") {
    title = "Nothing yet today";
    body = "Open a writing app and let FluentKey help.";
    cta = null;
  } else if (kind === "logging-off") {
    title = "Logging is turned off";
    body = "Turn it on in Settings to start building your Mistake Log.";
    cta = "Open Settings";
  }

  return (
    <div
      className="flex min-w-0 flex-1 flex-col items-center justify-center gap-3 px-8 text-center"
      style={{ backgroundColor: SURFACE[theme].list }}
    >
      {kind === "first-launch" && (
        <span className="text-[28px]" style={{ color: MODE_TINT.polish }}>✦</span>
      )}
      <p
        className="text-[15px] font-semibold"
        style={{ color: SURFACE[theme].text }}
      >
        {title}
      </p>
      {body && (
        <p
          className="max-w-xs text-[13px] leading-[1.5]"
          style={{ color: SURFACE[theme].textSecondary }}
        >
          {body}
        </p>
      )}
      {cta && (
        <button
          type="button"
          className="mt-2 rounded-[6px] px-3 py-1.5 text-[13px] font-medium text-white"
          style={{ backgroundColor: MODE_TINT.polish }}
        >
          {cta}
        </button>
      )}
    </div>
  );
}

function DBErrorState({ theme }) {
  return (
    <div
      className="flex min-w-0 flex-1 flex-col items-center justify-center gap-4 px-8 text-center"
      style={{ backgroundColor: SURFACE[theme].window }}
    >
      <span className="text-[36px]" style={{ color: "#F59E0B" }}>⚠︎</span>
      <p
        className="text-[16px] font-semibold"
        style={{ color: SURFACE[theme].text }}
      >
        Couldn't open the Mistake Log
      </p>
      <p
        className="max-w-md text-[13px] leading-[1.5]"
        style={{ color: SURFACE[theme].textSecondary }}
      >
        The local database can't be read. Your corrections are still
        working in the panel — only the log is affected.
      </p>
      <div className="mt-2 flex gap-2">
        <DetailButton theme={theme}>Show in Finder</DetailButton>
        <DetailButton theme={theme} variant="primary" tint={MODE_TINT.polish}>
          Retry
        </DetailButton>
      </div>
    </div>
  );
}

// === Composed window states ===

function StateDefault({ theme, width = 1100, height = 700 }) {
  const [selectedId, setSelectedId] = React.useState("c-001");
  const selected = SAMPLE_RECORDS.find((r) => r.id === selectedId) || null;
  return (
    <WindowFrame theme={theme} width={width} height={height} label={`1. Default · ${theme}`}>
      <TopBar theme={theme} />
      <div className="flex" style={{ height: height - 28 - 44 - 0 }}>
        <Sidebar theme={theme} activeId="all" />
        <ListPane
          theme={theme}
          records={SAMPLE_RECORDS}
          selectedId={selectedId}
          onSelect={setSelectedId}
        />
        <div
          className="flex"
          style={{
            width: 480,
            borderLeft: `0.5px solid ${SURFACE[theme].hairline}`,
          }}
        >
          <DetailPane theme={theme} record={selected} />
        </div>
      </div>
    </WindowFrame>
  );
}

function StateFiltered({ theme }) {
  const filtered = SAMPLE_RECORDS.filter((r) => r.categories.includes("word-choice"));
  return (
    <WindowFrame theme={theme} label={`2. Filtered: Word choice · ${theme}`}>
      <TopBar theme={theme} />
      <div className="flex" style={{ height: 700 - 28 - 44 }}>
        <Sidebar theme={theme} activeId="cat:word-choice" />
        <ListPane theme={theme} records={filtered} selectedId={null} />
        <div
          className="flex"
          style={{
            width: 480,
            borderLeft: `0.5px solid ${SURFACE[theme].hairline}`,
          }}
        >
          <DetailPane theme={theme} record={null} />
        </div>
      </div>
    </WindowFrame>
  );
}

function StateSearching({ theme }) {
  const [query, setQuery] = React.useState("home");
  const filtered = SAMPLE_RECORDS.filter((r) =>
    (r.original + " " + r.corrected).toLowerCase().includes(query.toLowerCase())
  );
  return (
    <WindowFrame theme={theme} label={`3. Searching · ${theme}`}>
      <TopBar theme={theme} query={query} onQueryChange={setQuery} />
      <div className="flex" style={{ height: 700 - 28 - 44 }}>
        <Sidebar theme={theme} activeId="all" query={query} />
        <ListPane theme={theme} records={filtered} selectedId={filtered[0]?.id} query={query} />
        <div
          className="flex"
          style={{
            width: 480,
            borderLeft: `0.5px solid ${SURFACE[theme].hairline}`,
          }}
        >
          <DetailPane theme={theme} record={filtered[0]} />
        </div>
      </div>
    </WindowFrame>
  );
}

function StateDetailEmpty({ theme }) {
  return (
    <WindowFrame theme={theme} label={`4. Detail empty · ${theme}`}>
      <TopBar theme={theme} />
      <div className="flex" style={{ height: 700 - 28 - 44 }}>
        <Sidebar theme={theme} activeId="all" />
        <ListPane theme={theme} records={SAMPLE_RECORDS} selectedId={null} />
        <div
          className="flex"
          style={{
            width: 480,
            borderLeft: `0.5px solid ${SURFACE[theme].hairline}`,
          }}
        >
          <DetailPane theme={theme} record={null} />
        </div>
      </div>
    </WindowFrame>
  );
}

function StateFirstLaunch({ theme }) {
  return (
    <WindowFrame theme={theme} label={`5. First launch · ${theme}`}>
      <TopBar theme={theme} />
      <div className="flex" style={{ height: 700 - 28 - 44 }}>
        <Sidebar theme={theme} activeId="all" />
        <ListPaneEmpty theme={theme} kind="first-launch" />
        <div
          className="flex"
          style={{
            width: 480,
            borderLeft: `0.5px solid ${SURFACE[theme].hairline}`,
          }}
        >
          <DetailPane theme={theme} record={null} />
        </div>
      </div>
    </WindowFrame>
  );
}

function StateLoggingOff({ theme }) {
  return (
    <WindowFrame theme={theme} label={`6. Logging off · ${theme}`}>
      <TopBar theme={theme} />
      <div className="flex" style={{ height: 700 - 28 - 44 }}>
        <Sidebar theme={theme} activeId="all" dimmed />
        <ListPaneEmpty theme={theme} kind="logging-off" />
        <div
          className="flex"
          style={{
            width: 480,
            borderLeft: `0.5px solid ${SURFACE[theme].hairline}`,
          }}
        >
          <DetailPane theme={theme} record={null} />
        </div>
      </div>
    </WindowFrame>
  );
}

function StateDBError({ theme }) {
  return (
    <WindowFrame theme={theme} label={`7. DB error · ${theme}`}>
      <div style={{ height: 700 - 28 }}>
        <DBErrorState theme={theme} />
      </div>
    </WindowFrame>
  );
}

function StateMinSize({ theme }) {
  return (
    <WindowFrame theme={theme} width={900} height={560} label={`8. Min size 900×560 · ${theme}`}>
      <TopBar theme={theme} />
      <div className="flex" style={{ height: 560 - 28 - 44 }}>
        <Sidebar theme={theme} activeId="all" />
        <ListPane theme={theme} records={SAMPLE_RECORDS} selectedId="c-001" />
        <div
          className="flex"
          style={{
            width: 420,
            borderLeft: `0.5px solid ${SURFACE[theme].hairline}`,
          }}
        >
          <DetailPane theme={theme} record={SAMPLE_RECORDS[0]} />
        </div>
      </div>
    </WindowFrame>
  );
}

// === Demo canvas ===

export default function App() {
  const themes = ["light", "dark"];
  return (
    <div className="flex min-h-screen flex-col items-center gap-12 bg-neutral-200 p-10 dark:bg-neutral-950">
      {themes.map((theme) => (
        <div key={theme} className="flex flex-col gap-10">
          <div
            className="text-[18px] font-bold"
            style={{ color: theme === "dark" ? "#F2F2F7" : "#1c1c1e" }}
          >
            {theme === "dark" ? "Dark mode" : "Light mode"}
          </div>
          <div className="flex flex-wrap gap-10">
            <StateDefault theme={theme} />
            <StateFiltered theme={theme} />
            <StateSearching theme={theme} />
            <StateDetailEmpty theme={theme} />
            <StateFirstLaunch theme={theme} />
            <StateLoggingOff theme={theme} />
            <StateDBError theme={theme} />
            <StateMinSize theme={theme} />
          </div>
        </div>
      ))}
    </div>
  );
}
