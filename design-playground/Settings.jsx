// FluentKey Settings — React/Tailwind mirror of the v2.0 Settings window.
//
// Companion to SETTINGS-SPEC.md (sealed). Visual reference for SwiftUI
// engineer port.
//
// States rendered:
//   1. General tab            (light + dark)
//   2. Features tab — F3 on   (default state)
//   3. Features tab — F3 off  (dependency rows auto-disabled)
//   4. Privacy tab
//   5. About tab
//   6. Clear-all-data confirmation modal (overlay)
//
// Tokens reused from sibling specs:
//   - MODE_TINT.polish (focus ring, primary buttons)
//   - SURFACE palette (per MISTAKE-LOG-SPEC.md §1)

import React from "react";

// === Tokens ===

const MODE_TINT = {
  polish: "rgb(107 141 235)",
};

const SURFACE = {
  light: {
    window: "#F2F2F2",
    content: "#FFFFFF",
    tabActive: "#E5E9F2",
    hairline: "rgba(0,0,0,0.08)",
    text: "#1c1c1e",
    textSecondary: "#6b7280",
    textTertiary: "#9ca3af",
    fieldBg: "rgba(0,0,0,0.05)",
  },
  dark: {
    window: "#1C1C1E",
    content: "#2C2C2E",
    tabActive: "#2D3340",
    hairline: "rgba(255,255,255,0.08)",
    text: "#F2F2F7",
    textSecondary: "#a1a1aa",
    textTertiary: "#71717a",
    fieldBg: "rgba(255,255,255,0.06)",
  },
};

const TABS = [
  { id: "general",  label: "General",  glyph: "⚙" },
  { id: "features", label: "Features", glyph: "🎚" },
  { id: "privacy",  label: "Privacy",  glyph: "🔒" },
  { id: "about",    label: "About",    glyph: "ⓘ" },
];

const FEATURES = [
  {
    id: "categorization",
    section: "logging",
    title: "Categorize each correction",
    desc: "Tag corrections with up to 6 patterns (grammar, word choice, register…). Powers the Mistake Log filter.",
    versionTag: "F2",
    available: true,
    requires: null,
  },
  {
    id: "mistakeLog",
    section: "logging",
    title: "Save corrections to Mistake Log",
    desc: "Replaced corrections are stored locally on this Mac. Open the Mistake Log anytime to review.",
    versionTag: "F3",
    available: true,
    requires: null,
  },
  {
    id: "explanations",
    section: "learning",
    title: "Show inline explanations",
    desc: "Click a marker beside a change to see why FluentKey made it.",
    versionTag: "F1",
    available: true,
    requires: null,
  },
  {
    id: "patternMemory",
    section: "learning",
    title: "Personal pattern memory",
    desc: "Coming with v2.1. Will use your Mistake Log to make corrections sharper for your specific patterns.",
    versionTag: "v2.1",
    available: false,
    requires: "mistakeLog",
  },
  {
    id: "practiceMode",
    section: "learning",
    title: "Practice mode",
    desc: "Coming with v2.2. Practice translating Korean to English with FluentKey checking your work.",
    versionTag: "v2.2",
    available: false,
    requires: null,
  },
  {
    id: "spacedRepetition",
    section: "learning",
    title: "Spaced repetition reviews",
    desc: "Coming with v2.2. Daily review cards from your Mistake Log.",
    versionTag: "v2.2",
    available: false,
    requires: "mistakeLog",
  },
];

const RETENTION_OPTIONS = [
  { id: "forever", label: "Forever" },
  { id: "oneYear", label: "1 year" },
  { id: "ninetyDays", label: "90 days" },
  { id: "off", label: "Off (don't store)" },
];

// === Atoms ===

function Switch({ checked, disabled, onChange, theme }) {
  const tint = MODE_TINT.polish;
  const trackOn = checked ? tint : (theme === "dark" ? "rgba(255,255,255,0.18)" : "rgba(0,0,0,0.18)");
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-disabled={disabled || undefined}
      onClick={disabled ? undefined : onChange}
      className="relative inline-flex h-[22px] w-[36px] items-center rounded-full transition-colors"
      style={{
        backgroundColor: trackOn,
        opacity: disabled ? 0.4 : 1,
        cursor: disabled ? "not-allowed" : "pointer",
      }}
    >
      <span
        className="absolute top-[2px] h-[18px] w-[18px] rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,0.25)] transition-transform"
        style={{
          transform: `translateX(${checked ? "16px" : "2px"})`,
        }}
      />
    </button>
  );
}

function SectionHeader({ children, theme }) {
  return (
    <div
      className="text-[10px] font-semibold uppercase tracking-wider"
      style={{ color: SURFACE[theme].textSecondary }}
    >
      {children}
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

function VersionSuffix({ tag, dependencyBlocked, theme }) {
  return (
    <span
      className="ml-3 text-[10px] font-semibold uppercase tracking-wider"
      style={{ color: SURFACE[theme].textTertiary }}
      title={dependencyBlocked ? "Enable Mistake Log first to use this feature." : undefined}
    >
      {tag}
    </span>
  );
}

function FeatureRow({ feature, value, onChange, dependencyBlocked, theme }) {
  const isPlaceholder = !feature.available;
  const disabled = isPlaceholder || dependencyBlocked;
  const dimmed = disabled;
  return (
    <div className="flex items-start justify-between gap-4 py-1">
      <div className="flex-1" style={{ opacity: dimmed ? 0.6 : 1 }}>
        <div
          className="flex items-baseline text-[14px] font-semibold"
          style={{ color: SURFACE[theme].text }}
        >
          {feature.title}
          <VersionSuffix tag={feature.versionTag} dependencyBlocked={dependencyBlocked} theme={theme} />
        </div>
        <p
          className="mt-1 text-[12px] leading-[1.5]"
          style={{ color: SURFACE[theme].textSecondary }}
        >
          {dependencyBlocked
            ? "Enable Mistake Log first to use this feature."
            : feature.desc}
        </p>
      </div>
      <div className="pt-1">
        <Switch
          checked={!!value}
          disabled={disabled}
          onChange={onChange}
          theme={theme}
        />
      </div>
    </div>
  );
}

// === Tab strip ===

function TabStrip({ active, onChange, theme }) {
  return (
    <div
      className="flex gap-1 px-3 py-2"
      style={{
        backgroundColor: SURFACE[theme].window,
        borderBottom: `0.5px solid ${SURFACE[theme].hairline}`,
      }}
    >
      {TABS.map((t) => {
        const isActive = active === t.id;
        return (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(t.id)}
            className="flex flex-col items-center gap-0.5 rounded-[6px] px-3 py-1.5"
            style={{
              backgroundColor: isActive ? SURFACE[theme].tabActive : "transparent",
              color: isActive ? SURFACE[theme].text : SURFACE[theme].textSecondary,
            }}
          >
            <span className="text-[16px]">{t.glyph}</span>
            <span className="text-[10px] font-medium">{t.label}</span>
          </button>
        );
      })}
    </div>
  );
}

// === Window chrome ===

function WindowFrame({ theme = "light", children, label, height = 640 }) {
  return (
    <div className="flex flex-col gap-2">
      <span
        className="text-[11px] font-medium uppercase tracking-wider"
        style={{ color: theme === "dark" ? "#a1a1aa" : "#6b7280" }}
      >
        {label}
      </span>
      <div
        className="overflow-hidden rounded-[10px]"
        style={{
          width: 560,
          height: height + 28,
          boxShadow: theme === "dark"
            ? "0 18px 40px rgba(0,0,0,0.55), inset 0 0 0 0.5px rgba(255,255,255,0.08)"
            : "0 16px 36px rgba(0,0,0,0.18), inset 0 0 0 0.5px rgba(0,0,0,0.08)",
          backgroundColor: SURFACE[theme].content,
        }}
      >
        {/* Title bar */}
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
            FluentKey Settings
          </span>
        </div>
        {children}
      </div>
    </div>
  );
}

// === Tab content ===

function GeneralTab({ theme }) {
  const [apiKey, setApiKey] = React.useState("sk-•••••••••••••••••••••••••sk-12");
  const [model, setModel] = React.useState("gpt-4o-mini");
  return (
    <div className="flex flex-col gap-7 p-7">
      <div className="flex flex-col gap-3">
        <SectionHeader theme={theme}>OpenAI</SectionHeader>
        <div className="flex flex-col gap-2">
          <label
            className="text-[12px]"
            style={{ color: SURFACE[theme].textSecondary }}
          >
            API key
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              className="flex-1 rounded-[6px] px-2.5 py-[6px] font-mono text-[12px] outline-none"
              style={{
                backgroundColor: SURFACE[theme].fieldBg,
                color: SURFACE[theme].text,
              }}
            />
            <button
              type="button"
              className="rounded-[6px] px-3 py-1.5 text-[12px] font-semibold"
              style={{
                color: SURFACE[theme].text,
                backgroundColor: theme === "dark" ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)",
              }}
            >
              Test
            </button>
          </div>
          <p
            className="text-[11px]"
            style={{ color: SURFACE[theme].textTertiary }}
          >
            Last test: ✓ key works (Apr 28, 14:32)
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <label
            className="text-[12px]"
            style={{ color: SURFACE[theme].textSecondary }}
          >
            Model
          </label>
          <select
            value={model}
            onChange={(e) => setModel(e.target.value)}
            className="rounded-[6px] px-2.5 py-[6px] text-[12px] outline-none"
            style={{
              backgroundColor: SURFACE[theme].fieldBg,
              color: SURFACE[theme].text,
            }}
          >
            <option value="gpt-4o-mini">gpt-4o-mini</option>
            <option value="gpt-4o">gpt-4o</option>
          </select>
        </div>
      </div>

      <Hairline theme={theme} />

      <div className="flex flex-col gap-3">
        <SectionHeader theme={theme}>Hotkey</SectionHeader>
        <div className="flex items-baseline justify-between">
          <span
            className="text-[14px]"
            style={{ color: SURFACE[theme].text }}
          >
            Trigger correction
          </span>
          <div className="flex flex-col items-end">
            <kbd
              className="rounded-[4px] px-2 py-[2px] font-mono text-[12px]"
              style={{
                backgroundColor: SURFACE[theme].fieldBg,
                color: SURFACE[theme].text,
              }}
            >
              ⌃⌥C
            </kbd>
            <span
              className="mt-1 text-[11px]"
              style={{ color: SURFACE[theme].textTertiary }}
            >
              Rebinding in a later version
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function FeaturesTab({ theme, mistakeLogOn }) {
  const [values, setValues] = React.useState(() => ({
    categorization: true,
    mistakeLog: !!mistakeLogOn,
    explanations: true,
    patternMemory: false,
    practiceMode: false,
    spacedRepetition: false,
  }));
  const [retention, setRetention] = React.useState("forever");

  // Sync prop on change (for the demo two-state rendering)
  React.useEffect(() => {
    setValues((v) => ({ ...v, mistakeLog: !!mistakeLogOn }));
  }, [mistakeLogOn]);

  function toggle(id) {
    setValues((v) => ({ ...v, [id]: !v[id] }));
  }

  const logging = FEATURES.filter((f) => f.section === "logging");
  const learning = FEATURES.filter((f) => f.section === "learning");

  function rowFor(f) {
    const dependencyBlocked = f.requires && !values[f.requires] && f.available;
    return (
      <FeatureRow
        key={f.id}
        feature={f}
        value={values[f.id]}
        onChange={() => toggle(f.id)}
        dependencyBlocked={dependencyBlocked}
        theme={theme}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6 p-7">
      <div className="flex flex-col gap-2.5">
        <SectionHeader theme={theme}>Logging</SectionHeader>
        <div className="flex flex-col gap-3">{logging.map(rowFor)}</div>
      </div>

      <Hairline theme={theme} />

      <div className="flex flex-col gap-2.5">
        <SectionHeader theme={theme}>Learning features</SectionHeader>
        <div className="flex flex-col gap-3">{learning.map(rowFor)}</div>
      </div>

      <Hairline theme={theme} />

      <div className="flex flex-col gap-2.5">
        <SectionHeader theme={theme}>Data retention</SectionHeader>
        <div className="flex items-center justify-between">
          <span
            className="text-[14px]"
            style={{ color: SURFACE[theme].text }}
          >
            Keep my Mistake Log
          </span>
          <select
            value={retention}
            onChange={(e) => setRetention(e.target.value)}
            className="rounded-[6px] px-2.5 py-[6px] text-[12px] outline-none"
            style={{
              backgroundColor: SURFACE[theme].fieldBg,
              color: SURFACE[theme].text,
            }}
          >
            {RETENTION_OPTIONS.map((o) => (
              <option key={o.id} value={o.id}>{o.label}</option>
            ))}
          </select>
        </div>
        <p
          className="text-[11px]"
          style={{ color: SURFACE[theme].textTertiary }}
        >
          Older corrections are removed from your Mac on the next quit.
        </p>
      </div>
    </div>
  );
}

function PrivacyTab({ theme, mistakeLogOn = true }) {
  return (
    <div className="flex flex-col gap-6 p-7">
      {mistakeLogOn && (
        <>
          <div className="flex flex-col gap-2.5">
            <SectionHeader theme={theme}>What FluentKey learned</SectionHeader>
            <p
              className="text-[12px] leading-[1.55]"
              style={{ color: SURFACE[theme].textSecondary }}
            >
              This space will fill in once you've accepted around 30 corrections
              with the Mistake Log enabled.
            </p>
            <p
              className="text-[12px] leading-[1.55]"
              style={{ color: SURFACE[theme].textSecondary }}
            >
              FluentKey will list patterns it has noticed and is using to make
              your corrections sharper — for example, "drops articles before
              abstract nouns." You'll be able to remove or edit any pattern.
            </p>
            <span
              className="text-[10px] font-semibold uppercase tracking-wider"
              style={{ color: SURFACE[theme].textTertiary }}
            >
              Coming with v2.1
            </span>
          </div>
          <Hairline theme={theme} />
        </>
      )}

      <div className="flex flex-col gap-2.5">
        <SectionHeader theme={theme}>Privacy summary</SectionHeader>
        <p
          className="text-[12px] leading-[1.55]"
          style={{ color: SURFACE[theme].textSecondary }}
        >
          FluentKey runs on your Mac. Your corrections, your API key, and
          your Mistake Log all stay on this device. FluentKey doesn't have a
          backend or analytics — it can't see your data, even by accident.
        </p>
        <p
          className="text-[12px] leading-[1.55]"
          style={{ color: SURFACE[theme].textSecondary }}
        >
          Corrections are sent directly to OpenAI when you trigger them.
          That's the only network call FluentKey makes.
        </p>
      </div>

      <Hairline theme={theme} />

      <div className="flex flex-col gap-2.5">
        <SectionHeader theme={theme}>Clear data</SectionHeader>
        <p
          className="text-[12px] leading-[1.55]"
          style={{ color: SURFACE[theme].textSecondary }}
        >
          Removes the Mistake Log database, the API key, all toggles, and any
          cached patterns. FluentKey will return to first-launch state.
        </p>
        <button
          type="button"
          className="self-start rounded-[6px] px-3 py-1.5 text-[12px] font-semibold text-white"
          style={{ backgroundColor: "#DC2626" }}
        >
          Clear all data
        </button>
      </div>
    </div>
  );
}

function AboutTab({ theme }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-7 py-12 text-center">
      <span
        className="text-[40px]"
        style={{ color: MODE_TINT.polish }}
      >
        ✦
      </span>
      <span
        className="text-[18px] font-bold"
        style={{ color: SURFACE[theme].text }}
      >
        FluentKey
      </span>
      <span
        className="text-[12px]"
        style={{ color: SURFACE[theme].textSecondary }}
      >
        Version 2.0 (Build 142)
      </span>
      <p
        className="mt-3 max-w-xs text-[12px] leading-[1.55]"
        style={{ color: SURFACE[theme].textSecondary }}
      >
        Made for non-native English writers who want to ship clear sentences
        without losing flow.
      </p>
      <div className="mt-6 flex w-full max-w-xs flex-col gap-2">
        <LinkRow theme={theme} label="Mistake Log help" />
        <LinkRow theme={theme} label="Acknowledgments" />
      </div>
    </div>
  );
}

function LinkRow({ theme, label }) {
  return (
    <button
      type="button"
      className="flex items-center justify-between rounded-[6px] px-3 py-2 text-left text-[13px]"
      style={{
        backgroundColor: SURFACE[theme].fieldBg,
        color: SURFACE[theme].text,
      }}
    >
      <span>{label}</span>
      <span style={{ color: SURFACE[theme].textTertiary }}>→</span>
    </button>
  );
}

// === Modal overlay ===

function ClearDataModal({ theme, onCancel, onConfirm }) {
  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center"
      style={{ backgroundColor: "rgba(0,0,0,0.35)" }}
    >
      <div
        className="flex w-[420px] flex-col gap-3 rounded-[10px] p-5"
        style={{
          backgroundColor: SURFACE[theme].content,
          boxShadow: "0 24px 48px rgba(0,0,0,0.4)",
        }}
      >
        <span
          className="text-[14px] font-semibold"
          style={{ color: SURFACE[theme].text }}
        >
          Clear all FluentKey data?
        </span>
        <p
          className="text-[12px] leading-[1.55]"
          style={{ color: SURFACE[theme].textSecondary }}
        >
          This removes your saved API key, the Mistake Log, all preferences,
          and any patterns FluentKey has learned. This cannot be undone.
        </p>
        <div className="mt-2 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-[6px] px-3 py-1.5 text-[12px] font-semibold"
            style={{
              color: SURFACE[theme].text,
              backgroundColor: theme === "dark" ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)",
            }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-[6px] px-3 py-1.5 text-[12px] font-semibold text-white"
            style={{ backgroundColor: "#DC2626" }}
          >
            Clear all data
          </button>
        </div>
      </div>
    </div>
  );
}

// === Composed states ===

function StateGeneral({ theme }) {
  const [active, setActive] = React.useState("general");
  return (
    <WindowFrame theme={theme} label={`1. General · ${theme}`} height={520}>
      <TabStrip active={active} onChange={setActive} theme={theme} />
      <div style={{ height: 520 - 52 - 28 }} className="overflow-y-auto">
        <GeneralTab theme={theme} />
      </div>
    </WindowFrame>
  );
}

function StateFeaturesOn({ theme }) {
  const [active, setActive] = React.useState("features");
  return (
    <WindowFrame theme={theme} label={`2. Features (F3 on) · ${theme}`} height={680}>
      <TabStrip active={active} onChange={setActive} theme={theme} />
      <div style={{ height: 680 - 52 - 28 }} className="overflow-y-auto">
        <FeaturesTab theme={theme} mistakeLogOn={true} />
      </div>
    </WindowFrame>
  );
}

function StateFeaturesOff({ theme }) {
  const [active, setActive] = React.useState("features");
  return (
    <WindowFrame theme={theme} label={`3. Features (F3 off — dependents disabled) · ${theme}`} height={680}>
      <TabStrip active={active} onChange={setActive} theme={theme} />
      <div style={{ height: 680 - 52 - 28 }} className="overflow-y-auto">
        <FeaturesTab theme={theme} mistakeLogOn={false} />
      </div>
    </WindowFrame>
  );
}

function StatePrivacy({ theme }) {
  const [active, setActive] = React.useState("privacy");
  return (
    <WindowFrame theme={theme} label={`4. Privacy · ${theme}`} height={620}>
      <TabStrip active={active} onChange={setActive} theme={theme} />
      <div style={{ height: 620 - 52 - 28 }} className="overflow-y-auto">
        <PrivacyTab theme={theme} mistakeLogOn />
      </div>
    </WindowFrame>
  );
}

function StateAbout({ theme }) {
  const [active, setActive] = React.useState("about");
  return (
    <WindowFrame theme={theme} label={`5. About · ${theme}`} height={460}>
      <TabStrip active={active} onChange={setActive} theme={theme} />
      <div style={{ height: 460 - 52 - 28 }} className="overflow-y-auto">
        <AboutTab theme={theme} />
      </div>
    </WindowFrame>
  );
}

function StateClearModal({ theme }) {
  const [active, setActive] = React.useState("privacy");
  return (
    <WindowFrame theme={theme} label={`6. Clear-all-data confirmation · ${theme}`} height={620}>
      <div className="relative" style={{ height: 620 }}>
        <TabStrip active={active} onChange={setActive} theme={theme} />
        <div style={{ height: 620 - 52 }} className="overflow-y-auto">
          <PrivacyTab theme={theme} mistakeLogOn />
        </div>
        <ClearDataModal theme={theme} onCancel={() => {}} onConfirm={() => {}} />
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
            <StateGeneral theme={theme} />
            <StateFeaturesOn theme={theme} />
            <StateFeaturesOff theme={theme} />
            <StatePrivacy theme={theme} />
            <StateAbout theme={theme} />
            <StateClearModal theme={theme} />
          </div>
        </div>
      ))}
    </div>
  );
}
