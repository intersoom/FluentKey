// FluentKey CorrectionPanel — React/Tailwind mirror of the SwiftUI panel.
//
// Phase 1 update: adds the **style preset toggle** (Casual / Formal / Concise)
// and the four **panel lifecycle states** (loading → streaming → ready → failed),
// plus the "re-streaming" state that fires when the user picks a different
// preset on a result that's already shown.
//
// How to use with claude.ai:
//   1. Copy the entire contents of this file.
//   2. Paste into a new conversation on https://claude.ai and ask Claude to
//      render it as an artifact and iterate on the design visually.
//   3. When you're happy with the look, copy the changes back into
//      /Sources/UI/CorrectionPanel.swift by translating the Tailwind styles
//      to SwiftUI modifiers (color → .foregroundColor, gap → spacing, etc.).
//
// Eight states are rendered side-by-side so the AI / engineer can compare:
//   - Loading                    (no text yet)
//   - Streaming (mid-response)   (text appearing, no diff, buttons disabled)
//   - Ready — Polish + Casual    (diff highlighted, buttons enabled)
//   - Ready — Polish + Formal
//   - Ready — Polish + Concise
//   - Ready — Translate          (translate uses casual default; preset row hidden)
//   - Re-streaming after preset change (buttons disabled, prior result faded)
//   - Failed
//
// Tokens used by the diff view:
//   { kind: "equal" | "inserted" | "removed", text: string }

import React from "react";

// === Tokens ===

const MODE_TINT = {
  polish: "rgb(107 141 235)", // cool lavender
  translate: "rgb(51 168 158)", // teal
};

const PRESETS = [
  { id: "casual", label: "Casual", shortcut: "1" },
  { id: "formal", label: "Formal", shortcut: "2" },
  { id: "concise", label: "Concise", shortcut: "3" },
];

// === Atoms ===

function ModeBadge({ mode }) {
  const label = mode === "translate" ? "TRANSLATE" : "POLISH";
  const icon = mode === "translate" ? "🌐" : "✨";
  const tint = MODE_TINT[mode];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wider"
      style={{
        color: tint,
        backgroundColor: `${tint.replace("rgb", "rgba").replace(")", " / 0.14)")}`,
        boxShadow: `inset 0 0 0 0.5px ${tint.replace("rgb", "rgba").replace(")", " / 0.18)")}`,
      }}
    >
      <span className="text-[10px]">{icon}</span>
      {label}
    </span>
  );
}

// Pill-row preset toggle. Sits to the right of the mode badge.
// - Active pill: solid, mode-tinted.
// - Inactive: low-contrast text, transparent background.
// - Disabled (during streaming): same as inactive but lower opacity, not clickable.
// - Each pill carries a shortcut hint (⌘1/2/3) shown only on hover or focus
//   to avoid visual clutter at rest.
function PresetToggle({ value, onChange, mode, disabled = false }) {
  const tint = MODE_TINT[mode];
  return (
    <div
      role="radiogroup"
      aria-label="Style preset"
      className={`inline-flex items-center gap-0.5 rounded-full p-0.5 ${
        disabled ? "opacity-50" : ""
      }`}
      style={{
        backgroundColor: "rgba(0,0,0,0.04)",
        boxShadow: "inset 0 0 0 0.5px rgba(0,0,0,0.05)",
      }}
    >
      {PRESETS.map((p) => {
        const isActive = value === p.id;
        return (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={isActive}
            disabled={disabled}
            onClick={() => onChange?.(p.id)}
            className={`group relative inline-flex items-center gap-1 rounded-full px-2.5 py-[3px] text-[11px] font-medium transition-colors ${
              isActive
                ? "text-white"
                : "text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white"
            }`}
            style={
              isActive
                ? { backgroundColor: tint }
                : undefined
            }
          >
            <span>{p.label}</span>
            <kbd
              className={`hidden rounded px-1 text-[9px] font-mono tracking-wide group-hover:inline group-focus-visible:inline ${
                isActive
                  ? "bg-white/25 text-white/85"
                  : "bg-black/[0.06] text-gray-500 dark:bg-white/10 dark:text-gray-400"
              }`}
            >
              ⌘{p.shortcut}
            </kbd>
          </button>
        );
      })}
    </div>
  );
}

// Diff-highlighted text (only used in the "ready" state — never during streaming).
function DiffText({ tokens, tint }) {
  return (
    <p className="text-[14px] leading-[1.6] text-gray-900 dark:text-gray-100">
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
            <span key={i} className="text-gray-400 line-through">
              {t.text}
            </span>
          );
        return null;
      })}
    </p>
  );
}

// Plain text used during "streaming" — no diff (mid-stream diff would flicker
// every chunk). A soft caret is appended to signal liveness.
function StreamingText({ text }) {
  return (
    <p className="text-[14px] leading-[1.6] text-gray-900 dark:text-gray-100">
      {text}
      <span
        className="ml-[1px] inline-block h-[1em] w-[2px] -translate-y-[0.05em] animate-pulse bg-gray-700 align-middle motion-reduce:animate-none dark:bg-gray-200"
        aria-hidden="true"
      />
    </p>
  );
}

function Button({ children, variant = "secondary", disabled = false, tint }) {
  const base =
    "inline-flex items-center justify-center rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors";
  const enabled =
    variant === "primary"
      ? "text-white"
      : "bg-gray-200 text-gray-900 hover:bg-gray-300 dark:bg-white/10 dark:text-gray-100 dark:hover:bg-white/15";
  const disabledStyles =
    variant === "primary"
      ? "text-white/80"
      : "bg-gray-200/50 text-gray-400 dark:bg-white/5 dark:text-gray-500";
  return (
    <button
      className={`${base} ${disabled ? disabledStyles : enabled} ${
        disabled ? "cursor-not-allowed" : ""
      }`}
      style={
        variant === "primary"
          ? { backgroundColor: disabled ? `${tint}99` : tint }
          : undefined
      }
      disabled={disabled}
    >
      {children}
    </button>
  );
}

// === Card wrapper ===

function Card({ children }) {
  return (
    <div className="w-[460px] overflow-hidden rounded-[14px] border border-black/[0.06] bg-white/85 shadow-[0_10px_22px_rgba(0,0,0,0.22)] backdrop-blur-xl dark:border-white/10 dark:bg-neutral-900/85">
      {children}
    </div>
  );
}

// Header row: mode badge on the left, preset pills on the right (polish only).
// During streaming, the preset row is shown but disabled — it stays in place so
// the layout doesn't shift when the panel transitions to ready.
function Header({ mode, preset, onPresetChange, presetDisabled }) {
  const showPresets = mode === "polish";
  return (
    <div className="flex items-center justify-between">
      <ModeBadge mode={mode} />
      {showPresets && (
        <PresetToggle
          value={preset}
          onChange={onPresetChange}
          mode={mode}
          disabled={presetDisabled}
        />
      )}
    </div>
  );
}

// === Lifecycle states ===

// Loading — the very first state, before any token has arrived.
// Compact: spinner + label only. No layout commitment yet.
function LoadingState() {
  return (
    <Card>
      <div className="flex items-center gap-2.5 px-5 py-[18px]">
        <div className="h-3 w-3 animate-spin rounded-full border-2 border-gray-300 border-t-blue-500 motion-reduce:animate-none" />
        <span className="text-[13px] font-medium text-gray-500">Polishing…</span>
      </div>
    </Card>
  );
}

// Streaming — partial text is in. Layout matches the ready state so the
// panel doesn't reflow when the rest arrives.
// Differences vs Ready:
//   - No diff highlighting (whole streamed text uses primary color, no insert/remove).
//   - A soft caret marks the live edge.
//   - Buttons are present but disabled (so the user can preview keyboard targets).
//   - The original line below is shown muted, identical to the ready state.
function StreamingState({ mode, preset, partialText, original }) {
  return (
    <Card>
      <div className="flex flex-col gap-3.5 p-[18px]">
        <Header
          mode={mode}
          preset={preset}
          onPresetChange={() => {}}
          presetDisabled
        />
        <StreamingText text={partialText} />
        <p className="text-[12px] text-gray-400 dark:text-gray-500">
          {original}
        </p>
        <div className="mt-1 flex justify-end gap-2">
          <Button disabled>Cancel</Button>
          <Button disabled>Copy</Button>
          <Button variant="primary" disabled tint={MODE_TINT[mode]}>
            Replace
          </Button>
        </div>
      </div>
    </Card>
  );
}

// Ready — full result in. Diff highlighting on, all buttons live.
function ReadyState({ result, preset, onPresetChange }) {
  const tint = MODE_TINT[result.mode];
  return (
    <Card>
      <div className="flex flex-col gap-3.5 p-[18px]">
        <Header
          mode={result.mode}
          preset={preset}
          onPresetChange={onPresetChange}
          presetDisabled={false}
        />
        <DiffText tokens={result.tokens} tint={tint} />
        <p className="text-[12px] text-gray-400 dark:text-gray-500">
          {result.original}
        </p>
        <div className="mt-1 flex justify-end gap-2">
          <Button>Cancel</Button>
          <Button>Copy</Button>
          <Button variant="primary" tint={tint}>
            Replace
          </Button>
        </div>
      </div>
    </Card>
  );
}

// Re-streaming — the user picked a different preset while looking at a ready
// result. We keep the previous corrected text visible but faded, so the user
// has continuity, while the new partial stream renders on top.
// This is the "intentional, not jarring" treatment requested by PM.
function RestreamingState({ mode, prevCorrected, preset, partialText, original }) {
  return (
    <Card>
      <div className="flex flex-col gap-3.5 p-[18px]">
        <Header
          mode={mode}
          preset={preset}
          onPresetChange={() => {}}
          presetDisabled
        />
        <div className="relative">
          {/* Faded prior result — sits behind the live stream as a ghost. */}
          <p className="absolute inset-0 select-none text-[14px] leading-[1.6] text-gray-300 dark:text-gray-600 pointer-events-none">
            {prevCorrected}
          </p>
          <StreamingText text={partialText} />
        </div>
        <p className="text-[12px] text-gray-400 dark:text-gray-500">{original}</p>
        <div className="mt-1 flex justify-end gap-2">
          <Button disabled>Cancel</Button>
          <Button disabled>Copy</Button>
          <Button variant="primary" disabled tint={MODE_TINT[mode]}>
            Replace
          </Button>
        </div>
      </div>
    </Card>
  );
}

function FailedState({ message }) {
  return (
    <Card>
      <div className="flex flex-col gap-3 p-[18px]">
        <div className="flex items-center gap-1.5">
          <span className="text-orange-500">⚠︎</span>
          <span className="text-[13px] font-semibold">Something went wrong</span>
        </div>
        <p className="text-[12px] text-gray-500">{message}</p>
        <div className="mt-1 flex justify-end gap-2">
          <Button>Cancel</Button>
          <Button variant="primary" tint="rgb(234 88 12)">
            Retry
          </Button>
        </div>
      </div>
    </Card>
  );
}

// === Demo data ===

const polishCasual = {
  mode: "polish",
  original: "I want go home now because i am really tired",
  tokens: [
    { kind: "equal", text: "I wanna " },
    { kind: "removed", text: "want " },
    { kind: "inserted", text: "head " },
    { kind: "equal", text: "home — " },
    { kind: "removed", text: "now because i am " },
    { kind: "inserted", text: "I'm " },
    { kind: "equal", text: "really tired" },
    { kind: "inserted", text: "." },
  ],
};

const polishFormal = {
  mode: "polish",
  original: "I want go home now because i am really tired",
  tokens: [
    { kind: "equal", text: "I would like " },
    { kind: "inserted", text: "to " },
    { kind: "equal", text: "go home " },
    { kind: "removed", text: "now " },
    { kind: "equal", text: "because " },
    { kind: "removed", text: "i am " },
    { kind: "inserted", text: "I am " },
    { kind: "equal", text: "extremely tired." },
  ],
};

const polishConcise = {
  mode: "polish",
  original: "I want go home now because i am really tired",
  tokens: [
    { kind: "removed", text: "I want go home now because i am really tired" },
    { kind: "inserted", text: "I'm exhausted — heading home." },
  ],
};

const translateResult = {
  mode: "translate",
  original: "오늘 회의 너무 길었어요",
  tokens: [{ kind: "inserted", text: "Today's meeting ran way too long." }],
};

// === Demo canvas ===

export default function App() {
  return (
    <div className="flex min-h-screen flex-wrap items-start justify-center gap-8 bg-neutral-200 p-10 dark:bg-neutral-950">
      <Labeled title="1. Loading">
        <LoadingState />
      </Labeled>

      <Labeled title="2. Streaming (mid-response)">
        <StreamingState
          mode="polish"
          preset="casual"
          partialText="I wanna head home — I'm really"
          original="I want go home now because i am really tired"
        />
      </Labeled>

      <Labeled title="3. Ready · Polish · Casual">
        <ReadyState result={polishCasual} preset="casual" />
      </Labeled>

      <Labeled title="4. Ready · Polish · Formal">
        <ReadyState result={polishFormal} preset="formal" />
      </Labeled>

      <Labeled title="5. Ready · Polish · Concise">
        <ReadyState result={polishConcise} preset="concise" />
      </Labeled>

      <Labeled title="6. Ready · Translate (no preset row)">
        <ReadyState result={translateResult} preset="casual" />
      </Labeled>

      <Labeled title="7. Re-streaming after preset change">
        <RestreamingState
          mode="polish"
          prevCorrected="I wanna head home — I'm really tired."
          preset="formal"
          partialText="I would like to go"
          original="I want go home now because i am really tired"
        />
      </Labeled>

      <Labeled title="8. Failed">
        <FailedState message="Rate limited. Try again shortly." />
      </Labeled>
    </div>
  );
}

function Labeled({ title, children }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-[11px] font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
        {title}
      </span>
      {children}
    </div>
  );
}
