// FluentKey ChipSystem — React/Tailwind mirror of the SwiftUI chip components.
//
// Companion to CHIP-SYSTEM-SPEC.md. Renders all 6 categories across the three
// surfaces that consume chips in v2.0:
//   - Panel chip row (max 2, dot-separated, below diff)
//   - Mistake Log detail pane (full set, wrapping)
//   - Mistake Log list-item dot row (color-only, glance density)
//
// Plus a token-reference grid showing each category in light + dark mode and
// the four interaction states (default / hover / pressed / disabled).
//
// How to use with claude.ai:
//   1. Copy this file.
//   2. Paste into a new conversation on https://claude.ai and ask Claude to
//      render it as an artifact for visual iteration.
//   3. Sealed values land in CHIP-SYSTEM-SPEC.md and the engineer Swift impl.

import React from "react";

// === Category tokens ===

// id, label, icon (using emoji as proxy for SF Symbols in JSX), light hue, dark hue.
// SF Symbol mapping noted; engineer translates emoji → systemName in Swift.

const CATEGORIES = [
  {
    id: "grammar",
    label: "Grammar",
    emoji: "🅰", // SF: text.alignleft
    lightHue: "#5B7DD6",
    darkHue: "#7E9BE6",
  },
  {
    id: "word-choice",
    label: "Word choice",
    emoji: "📖", // SF: character.book.closed
    lightHue: "#C76A4D",
    darkHue: "#E08A6E",
  },
  {
    id: "register",
    label: "Register",
    emoji: "👥", // SF: person.2
    lightHue: "#7C5BBF",
    darkHue: "#9B7DDC",
  },
  {
    id: "idiom",
    label: "Idiom",
    emoji: "💬", // SF: quote.bubble
    lightHue: "#2E8B7F",
    darkHue: "#5BAEA1",
  },
  {
    id: "redundancy",
    label: "Redundancy",
    emoji: "♻", // SF: arrow.triangle.2.circlepath
    lightHue: "#A88A2C",
    darkHue: "#C9A84F",
  },
  {
    id: "translation-artifact",
    label: "Translation artifact",
    emoji: "🌏", // SF: globe.asia.australia
    lightHue: "#B5495E",
    darkHue: "#D26B7E",
  },
];

// === Color helpers ===

function withAlpha(hex, alpha) {
  // Convert "#RRGGBB" + alpha 0..1 → "rgba(...)"
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// "Darken" a hex by mixing toward black. Used for label color on light bg.
function darken(hex, amount) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const mix = (c) => Math.round(c * (1 - amount));
  return `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`;
}

function lightenForDark(hex, amount) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const mix = (c) => Math.round(c + (255 - c) * amount);
  return `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`;
}

// === Chip atom ===

function CategoryChip({ category, mode = "light", state = "default", clickable = true }) {
  const hue = mode === "dark" ? category.darkHue : category.lightHue;

  // State token resolution per CHIP-SYSTEM-SPEC §4.
  const tokens = {
    default: { bgA: 0.14, borderA: 0.22, labelDarken: 0.1, labelLighten: 0.05 },
    hover: { bgA: 0.22, borderA: 0.3, labelDarken: 0.05, labelLighten: 0.0 },
    pressed: { bgA: 0.26, borderA: 0.34, labelDarken: 0.05, labelLighten: 0.0 },
    disabled: { bgA: 0.08, borderA: 0.14, labelDarken: 0.4, labelLighten: 0.4 },
  }[state];

  const bg = withAlpha(hue, tokens.bgA);
  const border = withAlpha(hue, tokens.borderA);
  const label = mode === "dark"
    ? lightenForDark(hue, tokens.labelLighten)
    : darken(hue, tokens.labelDarken);
  const iconColor = state === "disabled" ? withAlpha(hue, 0.6) : hue;

  return (
    <span
      role={clickable ? "button" : "status"}
      aria-label={
        clickable
          ? `Filter by ${category.label} category`
          : `${category.label} category`
      }
      className="inline-flex items-center rounded-full"
      style={{
        height: "22px",
        padding: "4px 9px",
        gap: "5px",
        backgroundColor: bg,
        boxShadow: `inset 0 0 0 0.5px ${border}`,
        cursor: clickable && state !== "disabled" ? "pointer" : "default",
      }}
    >
      <span
        aria-hidden="true"
        style={{
          color: iconColor,
          fontSize: "10px",
          fontWeight: 600,
          lineHeight: 1,
        }}
      >
        {category.emoji}
      </span>
      <span
        style={{
          color: label,
          fontSize: "12px",
          fontWeight: 500,
          letterSpacing: "0.1px",
          lineHeight: 1,
        }}
      >
        {category.label}
      </span>
    </span>
  );
}

// Compact dot form (Mistake Log list view).
function CategoryDot({ category, mode = "light" }) {
  const hue = mode === "dark" ? category.darkHue : category.lightHue;
  return (
    <span
      aria-hidden="true"
      title={category.label}
      className="inline-block rounded-full"
      style={{
        width: "6px",
        height: "6px",
        backgroundColor: hue,
      }}
    />
  );
}

function CategoryDotRow({ categories, mode = "light" }) {
  return (
    <span
      role="status"
      aria-label={`Categories: ${categories.map((c) => c.label).join(", ")}`}
      className="inline-flex items-center"
      style={{ gap: "3px" }}
    >
      {categories.map((c) => (
        <CategoryDot key={c.id} category={c} mode={mode} />
      ))}
    </span>
  );
}

// === Surface compositions ===

// (1) Panel chip row — max 2, dot-separated, below diff.
function PanelChipRow({ categories, mode = "light" }) {
  // Slice to max 2 per spec §3.
  const shown = categories.slice(0, 2);
  if (shown.length === 0) return null; // Collapsed — no placeholder.

  return (
    <div className="flex items-center" style={{ gap: "8px" }}>
      {shown.map((category, i) => (
        <React.Fragment key={category.id}>
          <CategoryChip category={category} mode={mode} clickable />
          {i < shown.length - 1 && (
            <span
              aria-hidden="true"
              style={{
                color: mode === "dark" ? "#8E8E93" : "#8E8E93",
                fontSize: "12px",
                lineHeight: 1,
                userSelect: "none",
              }}
            >
              ·
            </span>
          )}
        </React.Fragment>
      ))}
    </div>
  );
}

// (2) Mistake Log detail pane — full set, wrapping.
function DetailChipRow({ categories, mode = "light" }) {
  return (
    <div className="flex flex-wrap" style={{ gap: "6px" }}>
      {categories.map((category) => (
        <CategoryChip key={category.id} category={category} mode={mode} clickable />
      ))}
    </div>
  );
}

// (3) Mistake Log list-item dot row — color-only.
function ListItemDots({ categories, mode = "light" }) {
  return <CategoryDotRow categories={categories} mode={mode} />;
}

// === Demo surfaces ===

const DEMO_PANEL_BG_LIGHT = "#FFFFFF";
const DEMO_PANEL_BG_DARK = "#1C1C1E";

function PanelMockup({ mode }) {
  const tint = mode === "dark"
    ? "rgb(126, 155, 230)" // dark hue grammar (just for sample)
    : "rgb(91, 125, 214)";
  const bg = mode === "dark" ? DEMO_PANEL_BG_DARK : DEMO_PANEL_BG_LIGHT;
  const textPrimary = mode === "dark" ? "#F2F2F7" : "#1C1C1E";
  const textTertiary = mode === "dark" ? "#8E8E93" : "#8E8E93";

  // Two categories sample: grammar + word-choice.
  const sampleCategories = [
    CATEGORIES[0], // grammar
    CATEGORIES[1], // word-choice
  ];

  return (
    <div
      style={{
        width: "460px",
        background: bg,
        borderRadius: "16px",
        padding: "18px",
        color: textPrimary,
        boxShadow: mode === "dark"
          ? "0 8px 24px rgba(0,0,0,0.5)"
          : "0 8px 24px rgba(0,0,0,0.08)",
      }}
    >
      {/* Mode badge + preset row (faked from PHASE1-SPEC.md) */}
      <div className="flex items-center justify-between" style={{ marginBottom: "14px" }}>
        <span
          className="inline-flex items-center rounded-full px-2 py-0.5"
          style={{
            color: tint,
            backgroundColor: withAlpha(tint, 0.14),
            fontSize: "10px",
            fontWeight: 600,
            letterSpacing: "0.8px",
            gap: "5px",
          }}
        >
          ✨ POLISH
        </span>
        <div style={{ fontSize: "11px", color: textTertiary }}>
          Casual · Formal · Concise
        </div>
      </div>

      {/* Diff text (placeholder) */}
      <div style={{ fontSize: "14px", lineHeight: 1.55, marginBottom: "6px" }}>
        I want{" "}
        <span style={{ color: tint, fontWeight: 600 }}>to go</span> home now because{" "}
        <span style={{ color: tint, fontWeight: 600 }}>I'm</span> really tired.
      </div>

      {/* Chip row — 6pt above and below per spec §9 */}
      <div style={{ paddingTop: "6px", paddingBottom: "6px" }}>
        <PanelChipRow categories={sampleCategories} mode={mode} />
      </div>

      {/* Original (gray) */}
      <div style={{ fontSize: "12px", color: textTertiary }}>
        i want go home now because i am really tired
      </div>

      {/* Buttons row */}
      <div className="flex justify-end" style={{ gap: "6px", marginTop: "14px" }}>
        <button
          style={{
            fontSize: "12px",
            color: textTertiary,
            padding: "5px 9px",
            background: "transparent",
            border: "none",
            cursor: "pointer",
          }}
        >
          Cancel
        </button>
        <button
          style={{
            fontSize: "12px",
            fontWeight: 500,
            color: textPrimary,
            padding: "5px 11px",
            background: mode === "dark" ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)",
            borderRadius: "7px",
            border: "none",
            cursor: "pointer",
          }}
        >
          Copy
        </button>
        <button
          style={{
            fontSize: "12px",
            fontWeight: 600,
            color: "#FFFFFF",
            padding: "5px 11px",
            background: tint,
            borderRadius: "7px",
            border: "none",
            cursor: "pointer",
          }}
        >
          Replace
        </button>
      </div>
    </div>
  );
}

// Mistake Log list-item row mockup (just the chip + summary).
function ListItemMockup({ mode, categories }) {
  const bg = mode === "dark" ? "#2C2C2E" : "#FFFFFF";
  const textPrimary = mode === "dark" ? "#F2F2F7" : "#1C1C1E";
  const textSecondary = mode === "dark" ? "#AEAEB2" : "#3A3A3C";
  const textTertiary = mode === "dark" ? "#8E8E93" : "#8E8E93";

  return (
    <div
      style={{
        width: "640px",
        background: bg,
        borderRadius: "10px",
        padding: "12px 14px",
        display: "flex",
        flexDirection: "column",
        gap: "4px",
        color: textPrimary,
        boxShadow: mode === "dark"
          ? "inset 0 0 0 0.5px rgba(255,255,255,0.06)"
          : "inset 0 0 0 0.5px rgba(0,0,0,0.06)",
      }}
    >
      <div className="flex items-center justify-between" style={{ gap: "12px" }}>
        <div style={{ fontSize: "13px", fontWeight: 500 }}>
          I want to go home now because I'm really tired.
        </div>
        <ListItemDots categories={categories} mode={mode} />
      </div>
      <div style={{ fontSize: "11px", color: textTertiary }}>
        Slack · 2:14 PM
      </div>
    </div>
  );
}

// Mistake Log detail-pane mockup (just the chip header region).
function DetailHeaderMockup({ mode, categories }) {
  const bg = mode === "dark" ? "#1C1C1E" : "#F2F2F7";
  const card = mode === "dark" ? "#2C2C2E" : "#FFFFFF";
  const textPrimary = mode === "dark" ? "#F2F2F7" : "#1C1C1E";
  const textTertiary = mode === "dark" ? "#8E8E93" : "#8E8E93";

  return (
    <div style={{ background: bg, padding: "20px", borderRadius: "12px", width: "560px" }}>
      <div
        style={{
          background: card,
          borderRadius: "10px",
          padding: "16px",
          color: textPrimary,
          display: "flex",
          flexDirection: "column",
          gap: "10px",
        }}
      >
        <div style={{ fontSize: "11px", color: textTertiary }}>
          Slack · Today, 2:14 PM
        </div>
        <DetailChipRow categories={categories} mode={mode} />
        <div style={{ fontSize: "13px", lineHeight: 1.55 }}>
          I want to go home now because I'm really tired.
        </div>
        <div style={{ fontSize: "12px", color: textTertiary }}>
          i want go home now because i am really tired
        </div>
      </div>
    </div>
  );
}

// Token reference grid: every category × interaction state × mode.
function TokenGrid({ mode }) {
  const states = ["default", "hover", "pressed", "disabled"];
  const bg = mode === "dark" ? "#1C1C1E" : "#FFFFFF";
  const textHeader = mode === "dark" ? "#AEAEB2" : "#3A3A3C";

  return (
    <div
      style={{
        background: bg,
        padding: "20px",
        borderRadius: "12px",
        display: "flex",
        flexDirection: "column",
        gap: "14px",
        width: "max-content",
      }}
    >
      {/* Header row */}
      <div
        className="grid"
        style={{
          gridTemplateColumns: "160px repeat(4, 160px)",
          gap: "12px",
          fontSize: "11px",
          color: textHeader,
          fontWeight: 500,
          letterSpacing: "0.5px",
          textTransform: "uppercase",
        }}
      >
        <div></div>
        {states.map((s) => (
          <div key={s}>{s}</div>
        ))}
      </div>

      {CATEGORIES.map((c) => (
        <div
          key={c.id}
          className="grid"
          style={{
            gridTemplateColumns: "160px repeat(4, 160px)",
            gap: "12px",
            alignItems: "center",
          }}
        >
          <div style={{ fontSize: "12px", color: textHeader }}>{c.label}</div>
          {states.map((state) => (
            <div key={state}>
              <CategoryChip category={c} mode={mode} state={state} clickable />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

// === Top-level page ===

const SectionHeader = ({ children, mode }) => (
  <h2
    style={{
      fontSize: "13px",
      fontWeight: 600,
      letterSpacing: "0.4px",
      textTransform: "uppercase",
      color: mode === "dark" ? "#AEAEB2" : "#3A3A3C",
      margin: "32px 0 12px",
    }}
  >
    {children}
  </h2>
);

const ModeBlock = ({ mode }) => {
  const sampleTwo = [CATEGORIES[0], CATEGORIES[1]]; // grammar + word-choice
  const sampleAll = CATEGORIES;
  const pageBg = mode === "dark" ? "#000000" : "#F2F2F7";
  const textHeader = mode === "dark" ? "#F2F2F7" : "#1C1C1E";

  return (
    <div
      style={{
        background: pageBg,
        padding: "28px",
        color: textHeader,
        borderRadius: "16px",
        marginBottom: "32px",
      }}
    >
      <h1 style={{ fontSize: "16px", fontWeight: 700, marginBottom: "4px" }}>
        {mode === "dark" ? "Dark mode" : "Light mode"}
      </h1>
      <div
        style={{
          fontSize: "12px",
          color: mode === "dark" ? "#8E8E93" : "#3A3A3C",
        }}
      >
        Surface bg: {mode === "dark" ? "#1C1C1E (panel) / #2C2C2E (Log inset)" : "#FFFFFF (panel) / #F2F2F7 (Log)"}
      </div>

      <SectionHeader mode={mode}>1. Token grid (all 6 categories × 4 states)</SectionHeader>
      <TokenGrid mode={mode} />

      <SectionHeader mode={mode}>2. Panel chip row (max 2, below diff)</SectionHeader>
      <PanelMockup mode={mode} />

      <SectionHeader mode={mode}>3. Mistake Log detail pane (full set, wrapping)</SectionHeader>
      <DetailHeaderMockup mode={mode} categories={sampleAll} />

      <SectionHeader mode={mode}>
        4. Mistake Log list-item dot row (compact, glance density)
      </SectionHeader>
      <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
        <ListItemMockup mode={mode} categories={sampleTwo} />
        <ListItemMockup
          mode={mode}
          categories={[CATEGORIES[2], CATEGORIES[5]]}
        />
        <ListItemMockup
          mode={mode}
          categories={[CATEGORIES[0], CATEGORIES[1], CATEGORIES[3], CATEGORIES[4]]}
        />
      </div>

      <SectionHeader mode={mode}>5. No-chip case (F2 returned 0 categories)</SectionHeader>
      <div
        style={{
          fontSize: "12px",
          color: mode === "dark" ? "#8E8E93" : "#3A3A3C",
          background: mode === "dark" ? "#1C1C1E" : "#FFFFFF",
          padding: "16px",
          borderRadius: "10px",
          width: "max-content",
        }}
      >
        Chip row collapses entirely — no placeholder, no empty space reserved.
        Diff text sits directly above the original line. (Visual proof: panel
        height shrinks by ~28pt; this is the only place v2.0 allows reflow.)
      </div>
    </div>
  );
};

export default function ChipSystemMockup() {
  return (
    <div
      style={{
        fontFamily:
          "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif",
        background: "#E5E5EA",
        padding: "32px",
        minHeight: "100vh",
      }}
    >
      <ModeBlock mode="light" />
      <ModeBlock mode="dark" />
    </div>
  );
}
