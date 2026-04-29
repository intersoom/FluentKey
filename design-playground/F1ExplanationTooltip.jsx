// FluentKey F1ExplanationTooltip — React/Tailwind mock of the F1 inline
// explanation tooltip described in F1-EXPLANATION-TOOLTIP-SPEC.md.
//
// Renders the panel with the tooltip in 6 states side-by-side so the
// engineer / AI / designer can visually compare:
//   1. Ready — no marker open                  (idle)
//   2. Marker hover                            (mode-tint, no ring)
//   3. Marker focused                          (kbd focus ring)
//   4. Tooltip open — loading skeleton          (lazy fetch in flight)
//   5. Tooltip open — loaded (reason + chip)    (success state)
//   6. Tooltip open — error state               (couldn't load + retry)
//
// How to use with claude.ai:
//   1. Copy this file.
//   2. Paste into a new conversation on https://claude.ai and ask Claude
//      to render as an artifact for visual iteration.
//   3. Sealed values stay in F1-EXPLANATION-TOOLTIP-SPEC.md.
//
// This mock pulls category tokens from ChipSystem.jsx semantics, but
// inlines them here to keep the file self-contained as a single artifact.

import React from "react";

// === Tokens (from CHIP-SYSTEM-SPEC + PHASE1-SPEC) ===

const MODE_TINT = {
  polish: "rgb(107 141 235)", // cool lavender
  translate: "rgb(51 168 158)", // teal
};

const CATEGORIES = {
  grammar: { label: "Grammar", lightHue: "#5B7DD6", darkHue: "#7E9BE6" },
  "word-choice": { label: "Word choice", lightHue: "#C76A4D", darkHue: "#E08A6E" },
  register: { label: "Register", lightHue: "#7C5BBF", darkHue: "#9B7DDC" },
  idiom: { label: "Idiom", lightHue: "#2E8B7F", darkHue: "#5BAEA1" },
  redundancy: { label: "Redundancy", lightHue: "#A88A2C", darkHue: "#C9A84F" },
  "translation-artifact": {
    label: "Translation artifact",
    lightHue: "#B5495E",
    darkHue: "#D26B7E",
  },
};

// === Atoms ===

// Marker — the small inline `ⓘ` glyph beside a non-trivial diff token.
//
// State: idle | hover | focused | open | loading
function Marker({ state = "idle", tint, ariaLabel }) {
  const base =
    "ml-[3px] inline-flex h-[18px] w-[18px] items-center justify-center align-baseline";
  const fill = state === "open" || state === "loading";
  const opacity = state === "idle" ? "opacity-85" : "opacity-100";
  const glyphColor =
    state === "idle"
      ? "rgb(156 163 175)" // gray-400
      : tint;
  const ring =
    state === "focused"
      ? "ring-2 ring-blue-500 ring-offset-1 ring-offset-white dark:ring-offset-gray-950 rounded-full"
      : "";

  return (
    <span
      role="button"
      aria-label={ariaLabel}
      aria-expanded={state === "open" || state === "loading"}
      tabIndex={0}
      className={`${base} ${opacity} ${ring} cursor-pointer`}
    >
      <svg
        viewBox="0 0 16 16"
        width="11"
        height="11"
        fill={glyphColor}
        style={{ display: "inline-block" }}
      >
        {fill ? (
          // info.circle.fill
          <path d="M8 16A8 8 0 1 0 8 0a8 8 0 0 0 0 16Zm.93-9.412-1 4.705c-.07.34.029.533.304.533.194 0 .487-.07.686-.246l-.088.416c-.287.346-.92.598-1.465.598-.703 0-1.002-.422-.808-1.319l.738-3.468c.064-.293.006-.399-.287-.47l-.451-.081.082-.381 2.29-.287zM8 5.5a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z" />
        ) : (
          // info.circle
          <path d="M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14zm0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16zm.93-9.412-1 4.705c-.07.34.029.533.304.533.194 0 .487-.07.686-.246l-.088.416c-.287.346-.92.598-1.465.598-.703 0-1.002-.422-.808-1.319l.738-3.468c.064-.293.006-.399-.287-.47l-.451-.081.082-.381 2.29-.287zM8 5.5a1 1 0 1 1 0-2 1 1 0 0 1 0 2z" />
        )}
      </svg>
    </span>
  );
}

// Diff text with markers attached to non-trivial inserted/removed tokens.
//
// tokens: [{ kind, text, markerState? }]
function DiffWithMarkers({ tokens, tint, dark }) {
  return (
    <p className={`text-[14px] leading-[1.6] ${dark ? "text-gray-100" : "text-gray-900"}`}>
      {tokens.map((t, i) => {
        if (t.kind === "equal") return <span key={i}>{t.text}</span>;

        if (t.kind === "inserted") {
          return (
            <span key={i} className="font-semibold" style={{ color: tint }}>
              {t.text}
              {t.markerState && t.markerState !== "hidden" && (
                <Marker
                  state={t.markerState}
                  tint={tint}
                  ariaLabel={`Why was '${t.text.trim()}' added`}
                />
              )}
            </span>
          );
        }

        if (t.kind === "removed") {
          return (
            <span key={i}>
              {t.markerState && t.markerState !== "hidden" && t.markerLeading && (
                <Marker
                  state={t.markerState}
                  tint={tint}
                  ariaLabel={`Why was '${t.text.trim()}' removed`}
                />
              )}
              <span className={dark ? "text-gray-500 line-through" : "text-gray-400 line-through"}>
                {t.text}
              </span>
            </span>
          );
        }
        return null;
      })}
    </p>
  );
}

// === Tooltip body variants ===

// Loading skeleton (shimmer bars where reason will land).
function TooltipSkeleton({ dark, longLoading }) {
  const barBase = `block rounded ${dark ? "bg-white/10" : "bg-gray-200/80"}`;
  return (
    <div role="status" aria-live="polite" className="space-y-2">
      <span className={`${barBase} h-[10px] w-[88%] animate-pulse motion-reduce:animate-none`} />
      <span className={`${barBase} h-[10px] w-[64%] animate-pulse motion-reduce:animate-none`} />
      <div className="flex items-center justify-between pt-1.5">
        <span className={`${barBase} h-[8px] w-[80px] animate-pulse motion-reduce:animate-none`} />
        <button
          className={`text-[11px] font-medium underline-offset-2 hover:underline ${
            dark ? "text-gray-400" : "text-gray-500"
          }`}
        >
          Got it
        </button>
      </div>
      {longLoading && (
        <p
          className={`pt-1 text-[10px] ${dark ? "text-gray-400" : "text-gray-500"}`}
          aria-hidden="true"
        >
          loading…
        </p>
      )}
    </div>
  );
}

// Loaded reason + category chip.
function TooltipLoaded({ reason, category, dark }) {
  const cat = CATEGORIES[category];
  const hue = dark ? cat.darkHue : cat.lightHue;
  return (
    <div>
      <p className={`text-[13px] leading-[1.45] ${dark ? "text-gray-200" : "text-gray-800"}`}>
        {reason}
      </p>
      <div className="mt-2 flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-[8px] w-[8px] rounded-full"
            style={{ backgroundColor: hue }}
            aria-hidden="true"
          />
          <span
            className={`text-[11px] font-medium`}
            style={{ color: hue }}
          >
            {cat.label}
          </span>
        </span>
        <button
          className={`text-[11px] font-medium underline-offset-2 hover:underline ${
            dark ? "text-gray-400" : "text-gray-500"
          }`}
        >
          Got it
        </button>
      </div>
    </div>
  );
}

// Error state — tappable retry surface.
function TooltipError({ dark }) {
  return (
    <div role="alert">
      <p
        className={`cursor-pointer text-[13px] leading-[1.45] ${
          dark ? "text-gray-300" : "text-gray-700"
        }`}
      >
        Couldn't load the explanation for this change.{" "}
        <span className={dark ? "underline decoration-dotted text-gray-100" : "underline decoration-dotted text-gray-900"}>
          Tap to retry.
        </span>
      </p>
      <div className="mt-2 flex items-center justify-end">
        <button
          className={`text-[11px] font-medium underline-offset-2 hover:underline ${
            dark ? "text-gray-400" : "text-gray-500"
          }`}
        >
          Got it
        </button>
      </div>
    </div>
  );
}

// Tooltip container — the rounded box with arrow pointer at top.
function Tooltip({ arrowOffsetPx, dark, children }) {
  const bg = dark ? "bg-gray-900/85" : "bg-white/90";
  const border = dark ? "border-white/10" : "border-gray-200/60";
  const arrowFill = dark ? "rgb(17 24 39 / 0.85)" : "rgb(255 255 255 / 0.9)";
  const arrowStroke = dark ? "rgb(255 255 255 / 0.10)" : "rgb(229 231 235 / 0.6)";

  return (
    <div
      role="dialog"
      aria-modal="false"
      className={`relative mt-3 rounded-xl border ${border} ${bg} px-3.5 py-3.5 backdrop-blur-md`}
    >
      {/* Arrow */}
      <svg
        width="20"
        height="10"
        viewBox="0 0 20 10"
        className="absolute -top-[9px]"
        style={{ left: `${arrowOffsetPx}px` }}
      >
        <path d="M 0 10 L 10 0 L 20 10 Z" fill={arrowFill} stroke={arrowStroke} />
      </svg>
      {children}
    </div>
  );
}

// === Panel scaffold (lighter shell — see CorrectionPanel.jsx for full one) ===

function PanelShell({ title, dark, children, footnote }) {
  const surface = dark
    ? "bg-gray-950/60 border-white/10 text-gray-100"
    : "bg-white/70 border-gray-200/60 text-gray-900";
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between px-1">
        <span
          className={`text-[10px] font-semibold uppercase tracking-wider ${
            dark ? "text-gray-300" : "text-gray-500"
          }`}
        >
          {title}
        </span>
      </div>
      <div
        className={`w-[460px] rounded-2xl border p-4 backdrop-blur-md shadow-[0_18px_48px_-24px_rgba(15,23,42,0.35)] ${surface}`}
      >
        {/* Mode badge + preset row (compressed for tooltip-focused mock) */}
        <div className="mb-2.5 flex items-center justify-between">
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wider"
            style={{
              color: MODE_TINT.polish,
              backgroundColor: "rgba(107, 141, 235, 0.14)",
              boxShadow: "inset 0 0 0 0.5px rgba(107, 141, 235, 0.18)",
            }}
          >
            <span>✨</span>
            POLISH
          </span>
          <div
            className={`inline-flex items-center gap-0.5 rounded-full p-0.5 ${
              dark ? "bg-white/5" : "bg-gray-100/80"
            }`}
          >
            {["Casual", "Formal", "Concise"].map((p, i) => (
              <span
                key={p}
                className={`rounded-full px-2.5 py-[3px] text-[11px] font-medium ${
                  i === 0
                    ? dark
                      ? "bg-white/10 text-gray-100"
                      : "bg-white text-gray-900 shadow-sm"
                    : dark
                      ? "text-gray-400"
                      : "text-gray-500"
                }`}
              >
                {p}
              </span>
            ))}
          </div>
        </div>
        {children}
      </div>
      {footnote && (
        <span
          className={`px-1 text-[10px] ${
            dark ? "text-gray-400" : "text-gray-500"
          }`}
        >
          {footnote}
        </span>
      )}
    </div>
  );
}

// === Sample diffs ===

const SAMPLE_DIFF_BASE = [
  { kind: "equal", text: "I want " },
  { kind: "inserted", text: "to ", markerState: "hidden" },
  { kind: "equal", text: "go " },
  { kind: "inserted", text: "home ", markerState: "hidden" },
  { kind: "equal", text: "now." },
];

function diffWithMarker(state, targetText) {
  return SAMPLE_DIFF_BASE.map((t) =>
    t.text.trim() === targetText
      ? { ...t, markerState: state }
      : t.kind === "inserted"
        ? { ...t, markerState: "idle" }
        : t,
  );
}

const ORIGINAL_TEXT = "i want go home now";

// === Compose panel states ===

function PanelStateIdle({ dark }) {
  const tokens = SAMPLE_DIFF_BASE.map((t) =>
    t.kind === "inserted" ? { ...t, markerState: "idle" } : t,
  );
  return (
    <PanelShell title="1. Ready — markers idle" dark={dark} footnote="No tooltip open. Markers visible at rest.">
      <DiffWithMarkers tokens={tokens} tint={MODE_TINT.polish} dark={dark} />
      <ChipRow dark={dark} categories={["grammar", "word-choice"]} />
      <OriginalEcho text={ORIGINAL_TEXT} dark={dark} />
      <ButtonRow dark={dark} />
    </PanelShell>
  );
}

function PanelStateHover({ dark }) {
  const tokens = diffWithMarker("hover", "to");
  return (
    <PanelShell title="2. Marker hover" dark={dark} footnote="Pointer over marker. Glyph picks up mode tint.">
      <DiffWithMarkers tokens={tokens} tint={MODE_TINT.polish} dark={dark} />
      <ChipRow dark={dark} categories={["grammar", "word-choice"]} />
      <OriginalEcho text={ORIGINAL_TEXT} dark={dark} />
      <ButtonRow dark={dark} />
    </PanelShell>
  );
}

function PanelStateFocus({ dark }) {
  const tokens = diffWithMarker("focused", "to");
  return (
    <PanelShell title="3. Marker focused (kbd)" dark={dark} footnote="Tab landed on marker. 2pt focus ring visible.">
      <DiffWithMarkers tokens={tokens} tint={MODE_TINT.polish} dark={dark} />
      <ChipRow dark={dark} categories={["grammar", "word-choice"]} />
      <OriginalEcho text={ORIGINAL_TEXT} dark={dark} />
      <ButtonRow dark={dark} />
    </PanelShell>
  );
}

function PanelStateLoading({ dark, longLoading }) {
  const tokens = diffWithMarker("loading", "to");
  return (
    <PanelShell
      title={longLoading ? "4b. Tooltip — loading >800ms" : "4. Tooltip — loading"}
      dark={dark}
      footnote={
        longLoading
          ? "Slow path: skeleton + 'loading…' label appears after 800ms."
          : "First click — F1 LLM call in flight. Skeleton shimmer."
      }
    >
      <DiffWithMarkers tokens={tokens} tint={MODE_TINT.polish} dark={dark} />
      <Tooltip arrowOffsetPx={42} dark={dark}>
        <TooltipSkeleton dark={dark} longLoading={longLoading} />
      </Tooltip>
      <ChipRow dark={dark} categories={["grammar", "word-choice"]} />
      <OriginalEcho text={ORIGINAL_TEXT} dark={dark} />
      <ButtonRow dark={dark} />
    </PanelShell>
  );
}

function PanelStateLoaded({ dark }) {
  const tokens = diffWithMarker("open", "to");
  return (
    <PanelShell title="5. Tooltip — loaded" dark={dark} footnote="Reason + category chip rendered. Cached on correction record.">
      <DiffWithMarkers tokens={tokens} tint={MODE_TINT.polish} dark={dark} />
      <Tooltip arrowOffsetPx={42} dark={dark}>
        <TooltipLoaded
          reason={`added "to" — verb "want" takes a to-infinitive.`}
          category="grammar"
          dark={dark}
        />
      </Tooltip>
      <ChipRow dark={dark} categories={["grammar", "word-choice"]} />
      <OriginalEcho text={ORIGINAL_TEXT} dark={dark} />
      <ButtonRow dark={dark} />
    </PanelShell>
  );
}

function PanelStateError({ dark }) {
  const tokens = diffWithMarker("open", "to");
  return (
    <PanelShell title="6. Tooltip — error" dark={dark} footnote="LLM call failed or timed out. Whole body retriable.">
      <DiffWithMarkers tokens={tokens} tint={MODE_TINT.polish} dark={dark} />
      <Tooltip arrowOffsetPx={42} dark={dark}>
        <TooltipError dark={dark} />
      </Tooltip>
      <ChipRow dark={dark} categories={["grammar", "word-choice"]} />
      <OriginalEcho text={ORIGINAL_TEXT} dark={dark} />
      <ButtonRow dark={dark} />
    </PanelShell>
  );
}

// === Sub-components used inside the panel ===

function ChipRow({ dark, categories }) {
  return (
    <div className="mt-1.5 flex items-center gap-1.5">
      {categories.flatMap((id, i) => {
        const cat = CATEGORIES[id];
        const hue = dark ? cat.darkHue : cat.lightHue;
        const out = [
          <span
            key={id}
            className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-[3px] text-[11px] font-medium"
            style={{
              color: hue,
              backgroundColor: `${hue}24`,
              borderColor: `${hue}38`,
            }}
          >
            <span
              className="inline-block h-[6px] w-[6px] rounded-full"
              style={{ backgroundColor: hue }}
              aria-hidden="true"
            />
            {cat.label}
          </span>,
        ];
        if (i < categories.length - 1) {
          out.push(
            <span
              key={`${id}-sep`}
              className={dark ? "text-gray-500" : "text-gray-400"}
              aria-hidden="true"
            >
              ·
            </span>,
          );
        }
        return out;
      })}
    </div>
  );
}

function OriginalEcho({ text, dark }) {
  return (
    <p
      className={`mt-2 text-[12px] ${
        dark ? "text-gray-400" : "text-gray-500"
      }`}
    >
      "{text}"
    </p>
  );
}

function ButtonRow({ dark }) {
  const btnBase =
    "inline-flex items-center justify-center rounded-md px-3 py-1.5 text-[13px] font-medium";
  const ghost = dark
    ? "bg-white/5 text-gray-200 hover:bg-white/10"
    : "bg-gray-100 text-gray-700 hover:bg-gray-200";
  const primary = "text-white";
  return (
    <div className="mt-3 flex items-center justify-end gap-2">
      <button className={`${btnBase} ${ghost}`}>Cancel</button>
      <button className={`${btnBase} ${ghost}`}>Copy</button>
      <button
        className={`${btnBase} ${primary}`}
        style={{ backgroundColor: MODE_TINT.polish }}
      >
        Replace
      </button>
    </div>
  );
}

// === Story scaffold ===

function Surface({ dark, children }) {
  return (
    <div
      className={`rounded-3xl p-6 ${
        dark ? "bg-gray-950" : "bg-gradient-to-br from-slate-50 to-slate-100"
      }`}
    >
      <div
        className={`mb-4 text-[11px] font-semibold uppercase tracking-wider ${
          dark ? "text-gray-400" : "text-gray-500"
        }`}
      >
        {dark ? "Dark mode" : "Light mode"}
      </div>
      <div className="grid gap-5 lg:grid-cols-3">{children}</div>
    </div>
  );
}

export default function F1ExplanationTooltipMock() {
  return (
    <div className="min-h-screen space-y-6 bg-slate-100 p-6 text-gray-900">
      <header className="space-y-1">
        <h1 className="text-[22px] font-semibold tracking-tight">
          F1 Inline Explanation Tooltip
        </h1>
        <p className="text-[13px] text-gray-500">
          Companion to <code>F1-EXPLANATION-TOOLTIP-SPEC.md</code>. Six
          marker / tooltip states across light + dark mode.
        </p>
      </header>

      <Surface dark={false}>
        <PanelStateIdle dark={false} />
        <PanelStateHover dark={false} />
        <PanelStateFocus dark={false} />
        <PanelStateLoading dark={false} />
        <PanelStateLoaded dark={false} />
        <PanelStateError dark={false} />
        <PanelStateLoading dark={false} longLoading />
      </Surface>

      <Surface dark={true}>
        <PanelStateIdle dark={true} />
        <PanelStateHover dark={true} />
        <PanelStateFocus dark={true} />
        <PanelStateLoading dark={true} />
        <PanelStateLoaded dark={true} />
        <PanelStateError dark={true} />
      </Surface>

      <footer className="pt-4 text-[12px] text-gray-500">
        Spec sealed 2026-04-29. Engineer handoff fields documented in
        spec §10. Open items §11 do not block implementation.
      </footer>
    </div>
  );
}
