// FluentKey Onboarding — React/Tailwind mirror of the v2.0 first-launch
// modal flow.
//
// Companion to ONBOARDING-SPEC.md (sealed). Visual reference for SwiftUI
// engineer port. Renders all 5 steps × 2 branches (new + returning) ×
// light + dark mode, plus the API-key warning variant of step 5.

import React from "react";

// === Tokens ===

const MODE_TINT = "rgb(107 141 235)";  // #6B8DEB

const SURFACE = {
  light: {
    modal: "#FFFFFF",
    card: "#F8F9FA",
    hairline: "rgba(0,0,0,0.08)",
    text: "#1c1c1e",
    textSecondary: "#525a6b",
    textTertiary: "#9ca3af",
    fieldBg: "rgba(0,0,0,0.05)",
    page: "#E5E5E5",
  },
  dark: {
    modal: "#1C1C1E",
    card: "#28282A",
    hairline: "rgba(255,255,255,0.08)",
    text: "#F2F2F7",
    textSecondary: "#a1a1aa",
    textTertiary: "#71717a",
    fieldBg: "rgba(255,255,255,0.06)",
    page: "#0A0A0A",
  },
};

// === Atoms ===

function Switch({ checked, onChange, theme }) {
  const trackOn = checked ? MODE_TINT : (theme === "dark" ? "rgba(255,255,255,0.18)" : "rgba(0,0,0,0.18)");
  return (
    <button
      role="switch"
      aria-checked={checked}
      onClick={onChange}
      className="relative inline-flex h-[22px] w-[36px] items-center rounded-full transition-colors"
      style={{ backgroundColor: trackOn }}
    >
      <span
        className="absolute top-[2px] h-[18px] w-[18px] rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,0.25)] transition-transform"
        style={{ transform: `translateX(${checked ? "16px" : "2px"})` }}
      />
    </button>
  );
}

function Button({ children, variant = "secondary", onClick, theme }) {
  if (variant === "primary") {
    return (
      <button
        type="button"
        onClick={onClick}
        className="rounded-[8px] px-4 py-2 text-[13px] font-semibold text-white"
        style={{ backgroundColor: MODE_TINT }}
      >
        {children}
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-[8px] px-4 py-2 text-[13px] font-semibold"
      style={{
        color: SURFACE[theme].text,
        backgroundColor: theme === "dark" ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)",
      }}
    >
      {children}
    </button>
  );
}

function StepDots({ current, total, theme }) {
  return (
    <div
      className="flex items-center gap-2"
      role="progressbar"
      aria-valuenow={current}
      aria-valuemax={total}
    >
      {Array.from({ length: total }).map((_, i) => {
        const idx = i + 1;
        const passed = idx < current;
        const active = idx === current;
        const future = idx > current;
        const fill = active
          ? MODE_TINT
          : passed
          ? `${MODE_TINT.replace("rgb", "rgba").replace(")", " / 0.6)")}`
          : "transparent";
        return (
          <span
            key={idx}
            aria-hidden="true"
            className="block h-1.5 w-1.5 rounded-full"
            style={{
              backgroundColor: fill,
              border: future ? `1px solid ${SURFACE[theme].textTertiary}` : "none",
            }}
          />
        );
      })}
    </div>
  );
}

function CloseButton({ theme, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Close"
      className="flex h-7 w-7 items-center justify-center rounded-full text-[14px]"
      style={{
        color: SURFACE[theme].textSecondary,
        backgroundColor: "transparent",
      }}
    >
      ✕
    </button>
  );
}

// === Modal frame ===

function Modal({ theme, label, currentStep, totalSteps, hideDots = false, children }) {
  return (
    <div className="flex flex-col gap-2">
      <span
        className="text-[11px] font-medium uppercase tracking-wider"
        style={{ color: theme === "dark" ? "#a1a1aa" : "#6b7280" }}
      >
        {label}
      </span>
      <div
        className="flex flex-col"
        style={{
          width: 560,
          minHeight: 600,
          backgroundColor: SURFACE[theme].modal,
          borderRadius: 12,
          boxShadow: theme === "dark"
            ? "0 24px 48px rgba(0,0,0,0.55)"
            : "0 24px 48px rgba(0,0,0,0.18)",
        }}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between px-7 pt-6">
          {hideDots ? <span /> : <StepDots current={currentStep} total={totalSteps} theme={theme} />}
          <CloseButton theme={theme} onClick={() => {}} />
        </div>
        <div className="flex flex-1 flex-col gap-5 px-8 py-6">{children}</div>
      </div>
    </div>
  );
}

// === Steps ===

function StepWelcome({ theme, branch }) {
  const isReturning = branch === "returning";
  return (
    <Modal
      theme={theme}
      label={`1. Welcome (${branch}) · ${theme}`}
      currentStep={1}
      totalSteps={isReturning ? 4 : 5}
      hideDots
    >
      <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
        <span className="text-[48px]" style={{ color: MODE_TINT }}>✦</span>
        <h2 className="text-[22px] font-bold" style={{ color: SURFACE[theme].text }}>
          {isReturning ? "Welcome back" : "FluentKey 2.0"}
        </h2>
        <p
          className="max-w-md text-[14px] leading-[1.55]"
          style={{ color: SURFACE[theme].textSecondary }}
        >
          {isReturning
            ? "You're upgrading to FluentKey 2.0 — same fast corrections, with a new learning loop layered on top. Let's walk through what's new."
            : "FluentKey now learns from every correction you accept, so it can sharpen your English over time — without ever leaving your writing apps."}
        </p>
        <p className="text-[12px]" style={{ color: SURFACE[theme].textTertiary }}>
          Let's set you up. (~ 1 minute)
        </p>
        <div className="mt-4">
          <Button variant="primary" theme={theme}>Get started</Button>
        </div>
      </div>
    </Modal>
  );
}

function StepHowItWorks({ theme, branch }) {
  const isReturning = branch === "returning";
  return (
    <Modal
      theme={theme}
      label={`2. How it works (${branch}) · ${theme}`}
      currentStep={2}
      totalSteps={isReturning ? 4 : 5}
    >
      <h2 className="text-[20px] font-bold" style={{ color: SURFACE[theme].text }}>
        How FluentKey works
      </h2>
      <div className="flex flex-col gap-2.5">
        <FlowCard theme={theme} glyph="⌨︎" text="You write — anywhere on your Mac" />
        <Arrow theme={theme} />
        <FlowCard theme={theme} glyph="⌃⌥C" text="You hit the hotkey" />
        <Arrow theme={theme} />
        <FlowCard theme={theme} glyph="✨" text="FluentKey gives you a fluent rewrite to Replace inline" />
        <Arrow theme={theme} />
        <FlowCard theme={theme} glyph="📚" text="Each correction becomes a data point about your English — surfaced in the Mistake Log" highlight />
      </div>
      <div className="mt-auto flex items-center justify-between pt-4">
        <Button theme={theme}>Skip</Button>
        <Button variant="primary" theme={theme}>Continue</Button>
      </div>
    </Modal>
  );
}

function FlowCard({ theme, glyph, text, highlight }) {
  return (
    <div
      className="flex items-center gap-3 rounded-[8px] px-4 py-3"
      style={{
        backgroundColor: highlight
          ? (theme === "dark" ? "rgba(107,141,235,0.12)" : "rgba(107,141,235,0.08)")
          : SURFACE[theme].card,
      }}
    >
      <span
        className="flex h-8 w-9 shrink-0 items-center justify-center text-[14px] font-bold"
        style={{
          color: highlight ? MODE_TINT : SURFACE[theme].text,
        }}
      >
        {glyph}
      </span>
      <span
        className="text-[13px] leading-[1.5]"
        style={{ color: SURFACE[theme].text }}
      >
        {text}
      </span>
    </div>
  );
}

function Arrow({ theme }) {
  return (
    <span
      aria-hidden="true"
      className="self-center text-[14px]"
      style={{ color: SURFACE[theme].textTertiary }}
    >
      ↓
    </span>
  );
}

function StepApiKey({ theme }) {
  const [key, setKey] = React.useState("");
  const [testResult, setTestResult] = React.useState(null);
  return (
    <Modal
      theme={theme}
      label={`3. API key (new only) · ${theme}`}
      currentStep={3}
      totalSteps={5}
    >
      <h2 className="text-[20px] font-bold" style={{ color: SURFACE[theme].text }}>
        Your OpenAI API key
      </h2>
      <p className="text-[13px] leading-[1.55]" style={{ color: SURFACE[theme].textSecondary }}>
        FluentKey calls OpenAI on your behalf when you trigger a correction.
        The key stays on your Mac — FluentKey has no backend.
      </p>
      <div className="flex flex-col gap-2">
        <label className="text-[12px]" style={{ color: SURFACE[theme].textSecondary }}>
          API key
        </label>
        <input
          type="text"
          value={key}
          onChange={(e) => setKey(e.target.value)}
          placeholder="sk-•••••"
          className="rounded-[6px] px-2.5 py-[7px] font-mono text-[12px] outline-none"
          style={{ backgroundColor: SURFACE[theme].fieldBg, color: SURFACE[theme].text }}
        />
        <div className="flex items-center gap-2">
          <Button theme={theme} onClick={() => setTestResult("ok")}>
            Test key
          </Button>
          {testResult === "ok" && (
            <span className="text-[12px]" style={{ color: "#22C55E" }}>
              ✓ Key works.
            </span>
          )}
        </div>
      </div>
      <div className="mt-2 flex flex-col gap-1">
        <span className="text-[12px] font-semibold" style={{ color: SURFACE[theme].text }}>
          Don't have one?
        </span>
        <span className="text-[12px]" style={{ color: SURFACE[theme].textSecondary }}>
          Open platform.openai.com → API Keys → Create new
        </span>
      </div>
      <div className="mt-auto flex items-center justify-between pt-4">
        <Button theme={theme}>Skip for now</Button>
        <Button variant="primary" theme={theme}>Continue</Button>
      </div>
    </Modal>
  );
}

function StepFeatures({ theme, branch }) {
  const isReturning = branch === "returning";
  const totalSteps = isReturning ? 4 : 5;
  const stepNum = isReturning ? 3 : 4;
  const [vals, setVals] = React.useState({
    explanations: true,
    categorization: true,
    mistakeLog: false,
  });
  function flip(k) { setVals((v) => ({ ...v, [k]: !v[k] })); }

  return (
    <Modal
      theme={theme}
      label={`${stepNum}. Per-feature opt-in (${branch}) · ${theme}`}
      currentStep={stepNum}
      totalSteps={totalSteps}
    >
      <h2 className="text-[20px] font-bold" style={{ color: SURFACE[theme].text }}>
        Choose what FluentKey can learn from
      </h2>
      <p className="text-[13px] leading-[1.55]" style={{ color: SURFACE[theme].textSecondary }}>
        These features are all optional. You can change any of them later in
        Settings.
      </p>
      <div className="flex flex-col gap-3">
        <OptInRow
          theme={theme}
          title="Show inline explanations"
          desc="Click a marker beside a change to see why FluentKey made it."
          privacy="No data leaves your Mac for this."
          checked={vals.explanations}
          onChange={() => flip("explanations")}
        />
        <OptInRow
          theme={theme}
          title="Categorize each correction"
          desc="Tag corrections with patterns like grammar, word choice, register."
          privacy="Powers the Mistake Log filter."
          checked={vals.categorization}
          onChange={() => flip("categorization")}
        />
        <OptInRow
          theme={theme}
          title="Save corrections to Mistake Log"
          desc="Each correction you accept is stored locally on this Mac so you can review your patterns."
          privacy="Stays on this device. Never uploaded."
          checked={vals.mistakeLog}
          onChange={() => flip("mistakeLog")}
        />
      </div>
      <div className="mt-auto flex items-center justify-between pt-4">
        <Button theme={theme}>Skip</Button>
        <Button variant="primary" theme={theme}>Continue</Button>
      </div>
    </Modal>
  );
}

function OptInRow({ theme, title, desc, privacy, checked, onChange }) {
  return (
    <div
      className="rounded-[8px] p-4"
      style={{ backgroundColor: SURFACE[theme].card }}
    >
      <div className="flex items-start justify-between gap-4">
        <span className="text-[15px] font-semibold" style={{ color: SURFACE[theme].text }}>
          {title}
        </span>
        <Switch checked={checked} onChange={onChange} theme={theme} />
      </div>
      <p
        className="mt-1 text-[13px] leading-[1.55]"
        style={{ color: SURFACE[theme].textSecondary }}
      >
        {desc}
      </p>
      <p
        className="mt-1.5 text-[12px] leading-[1.55]"
        style={{ color: SURFACE[theme].textTertiary }}
      >
        → {privacy}
      </p>
    </div>
  );
}

function StepDone({ theme, branch, missingApiKey = false }) {
  const isReturning = branch === "returning";
  const totalSteps = isReturning ? 4 : 5;
  return (
    <Modal
      theme={theme}
      label={`${totalSteps}. You're set (${branch}${missingApiKey ? ", missing key" : ""}) · ${theme}`}
      currentStep={totalSteps}
      totalSteps={totalSteps}
    >
      {missingApiKey && (
        <div
          className="flex items-start gap-3 rounded-[8px] p-3"
          style={{
            backgroundColor: theme === "dark" ? "rgba(245,158,11,0.16)" : "rgba(245,158,11,0.12)",
            border: `1px solid ${theme === "dark" ? "rgba(245,158,11,0.4)" : "rgba(245,158,11,0.5)"}`,
          }}
        >
          <span className="text-[16px]" style={{ color: "#F59E0B" }}>⚠</span>
          <div className="flex flex-1 flex-col gap-2">
            <p className="text-[13px]" style={{ color: SURFACE[theme].text }}>
              You haven't added an API key yet — corrections will fail until
              you add one in Settings.
            </p>
            <Button variant="primary" theme={theme}>Open Settings now</Button>
          </div>
        </div>
      )}
      <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
        <span
          className="flex h-16 w-16 items-center justify-center rounded-full text-[28px] text-white"
          style={{ backgroundColor: MODE_TINT }}
        >
          ✓
        </span>
        <h2 className="text-[22px] font-bold" style={{ color: SURFACE[theme].text }}>
          You're set
        </h2>
        <p
          className="max-w-md text-[14px] leading-[1.55]"
          style={{ color: SURFACE[theme].textSecondary }}
        >
          FluentKey is ready. Hit ⌃⌥C anywhere on your Mac and start writing.
        </p>
        <p
          className="max-w-md text-[12px] leading-[1.55]"
          style={{ color: SURFACE[theme].textTertiary }}
        >
          Anything you change your mind about lives in Settings → Features
          (⌘,).
        </p>
        <div className="mt-2 flex flex-col items-center gap-2">
          <Button variant="primary" theme={theme}>Open a writing app</Button>
          <Button theme={theme}>Done</Button>
        </div>
      </div>
    </Modal>
  );
}

// === Demo canvas ===

export default function App() {
  const themes = ["light", "dark"];
  return (
    <div
      className="flex min-h-screen flex-col items-center gap-12 p-10"
      style={{ backgroundColor: "#E5E5E5" }}
    >
      {themes.map((theme) => (
        <div
          key={theme}
          className="flex flex-col gap-10 p-10"
          style={{ backgroundColor: SURFACE[theme].page, borderRadius: 12 }}
        >
          <h1
            className="text-[20px] font-bold"
            style={{ color: theme === "dark" ? "#F2F2F7" : "#1c1c1e" }}
          >
            {theme === "dark" ? "Dark mode" : "Light mode"}
          </h1>

          <SectionHeader theme={theme}>Net-new user (5 steps)</SectionHeader>
          <div className="flex flex-wrap gap-8">
            <StepWelcome theme={theme} branch="new" />
            <StepHowItWorks theme={theme} branch="new" />
            <StepApiKey theme={theme} />
            <StepFeatures theme={theme} branch="new" />
            <StepDone theme={theme} branch="new" />
            <StepDone theme={theme} branch="new" missingApiKey />
          </div>

          <SectionHeader theme={theme}>Returning v1 user (4 steps, API key step skipped)</SectionHeader>
          <div className="flex flex-wrap gap-8">
            <StepWelcome theme={theme} branch="returning" />
            <StepHowItWorks theme={theme} branch="returning" />
            <StepFeatures theme={theme} branch="returning" />
            <StepDone theme={theme} branch="returning" />
          </div>
        </div>
      ))}
    </div>
  );
}

function SectionHeader({ theme, children }) {
  return (
    <div
      className="text-[11px] font-semibold uppercase tracking-wider"
      style={{ color: theme === "dark" ? "#a1a1aa" : "#6b7280" }}
    >
      {children}
    </div>
  );
}
