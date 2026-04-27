// FluentKey CorrectionPanel — React/Tailwind mirror of the SwiftUI panel.
//
// How to use with claude.ai:
//   1. Copy the entire contents of this file.
//   2. Paste into a new conversation on https://claude.ai and ask Claude to
//      render it as an artifact and iterate on the design visually.
//   3. When you're happy with the look, copy the changes back into
//      /Sources/UI/CorrectionPanel.swift by translating the Tailwind styles
//      to SwiftUI modifiers (color → .foregroundColor, gap → spacing, etc.).
//
// Four states are rendered side-by-side so the AI can compare them:
//   - Polish (English → fluent English)
//   - Translate (Korean → English)
//   - Loading
//   - Failed
//
// Tokens used by the diff view:
//   { kind: "equal" | "inserted" | "removed", text: string }

import React from "react";

// --- Atoms ---------------------------------------------------------------

function ModeBadge({ mode }) {
  const label = mode === "translate" ? "TRANSLATE" : "POLISH";
  const icon = mode === "translate" ? "🌐" : "✨";
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/10 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-blue-600">
      <span className="text-[10px]">{icon}</span>
      {label}
    </span>
  );
}

function DiffText({ tokens }) {
  return (
    <p className="text-[14px] leading-[1.6] text-gray-900 dark:text-gray-100">
      {tokens.map((t, i) => {
        if (t.kind === "equal") return <span key={i}>{t.text}</span>;
        if (t.kind === "inserted")
          return (
            <span key={i} className="font-semibold text-green-600">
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

function Button({ children, variant = "secondary", onClick }) {
  const base =
    "inline-flex items-center justify-center rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors";
  const styles =
    variant === "primary"
      ? "bg-blue-600 text-white hover:bg-blue-700"
      : "bg-gray-200 text-gray-900 hover:bg-gray-300 dark:bg-white/10 dark:text-gray-100 dark:hover:bg-white/15";
  return (
    <button className={`${base} ${styles}`} onClick={onClick}>
      {children}
    </button>
  );
}

// --- Card wrapper --------------------------------------------------------

function Card({ children }) {
  return (
    <div
      className="w-[460px] rounded-[14px] border border-black/[0.06] bg-white/80 shadow-[0_10px_22px_rgba(0,0,0,0.22)] backdrop-blur-xl dark:border-white/10 dark:bg-neutral-900/80"
    >
      {children}
    </div>
  );
}

// --- States --------------------------------------------------------------

function ReadyState({ result }) {
  const subject = result.mode === "translate" ? "Translated" : "Corrected";
  return (
    <Card>
      <div className="flex flex-col gap-3.5 p-[18px]">
        <ModeBadge mode={result.mode} />
        <DiffText tokens={result.tokens} />
        <p className="text-[12px] text-gray-400 dark:text-gray-500">
          {result.original}
        </p>
        <div className="mt-1 flex justify-end gap-2">
          <Button>Cancel</Button>
          <Button>Copy</Button>
          <Button variant="primary">Replace</Button>
        </div>
      </div>
    </Card>
  );
}

function LoadingState() {
  return (
    <Card>
      <div className="flex items-center gap-2.5 px-5 py-[18px]">
        <div className="h-3 w-3 animate-spin rounded-full border-2 border-gray-300 border-t-blue-500" />
        <span className="text-[13px] font-medium text-gray-500">Polishing…</span>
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
          <Button variant="primary">Retry</Button>
        </div>
      </div>
    </Card>
  );
}

// --- Demo canvas ---------------------------------------------------------

const polishResult = {
  mode: "polish",
  original: "I want go home now because i am really tired",
  tokens: [
    { kind: "equal", text: "I want " },
    { kind: "inserted", text: "to " },
    { kind: "equal", text: "go home now because " },
    { kind: "removed", text: "i am" },
    { kind: "inserted", text: "I'm" },
    { kind: "equal", text: " really tired" },
    { kind: "inserted", text: "." },
  ],
};

const translateResult = {
  mode: "translate",
  original: "오늘 회의 너무 길었어요",
  tokens: [{ kind: "inserted", text: "Today's meeting ran way too long." }],
};

export default function App() {
  return (
    <div className="flex min-h-screen flex-wrap items-start justify-center gap-8 bg-neutral-200 p-10 dark:bg-neutral-950">
      <ReadyState result={polishResult} />
      <ReadyState result={translateResult} />
      <LoadingState />
      <FailedState message="Rate limited. Try again shortly." />
    </div>
  );
}
