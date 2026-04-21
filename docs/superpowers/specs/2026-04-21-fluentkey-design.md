# FluentKey Design Spec

**Date:** 2026-04-21
**Status:** Draft

## Overview

FluentKey is a macOS menu-bar utility that corrects selected text into
fluent, native-sounding English from anywhere in the system. The user
selects text in any app, presses a global hotkey, reviews the suggested
correction in a floating popup, and confirms the replacement.

### Goals

- Fast: selection to corrected text in < 2 seconds on normal network.
- System-wide: works in any macOS app that supports text selection and
  paste (Slack, Notion, Mail, Safari, VS Code, Terminal, etc.).
- Non-intrusive: menu-bar only, no Dock icon, no interference until
  triggered by the hotkey.
- Two modes, auto-detected:
  - **Polish** — awkward English is rewritten into fluent English.
  - **Translate** — Korean text is translated into fluent English.

### Non-goals (v1)

- No Services menu entry (planned for v2 as an additive trigger).
- No PopClip-style floating selection button.
- No local LLM fallback.
- No multi-language support beyond Korean and English.
- No streaming UI (single request/response is sufficient at this length).

## User Flow

1. User drags to select a sentence in any app.
2. User presses the global hotkey (default `⌃⌥C`, configurable).
3. FluentKey reads the selection by simulating `⌘C` against a backed-up
   pasteboard, detects the language, and calls OpenAI for a correction.
4. A floating panel appears near the cursor showing original, corrected,
   and a token-level diff, plus `Replace`, `Copy`, and `Cancel` buttons.
5. On `Replace` (or `Enter`), FluentKey writes the corrected text to the
   pasteboard, simulates `⌘V` to paste in place, and restores the user's
   original pasteboard contents.

## Architecture

### Form factor

- SwiftUI + AppKit macOS app.
- `LSUIElement = true` — menu-bar only, no Dock icon.
- Minimum macOS target: 13.0 (Ventura).

### Module layout

```
FluentKey/
├── App/
│   ├── FluentKeyApp.swift           // @main
│   └── AppDelegate.swift
│
├── Core/                             // Pure logic, unit-testable
│   ├── LanguageDetector.swift
│   ├── CorrectionService.swift       // protocol
│   ├── OpenAICorrectionService.swift // impl
│   └── DiffBuilder.swift
│
├── System/                           // Thin macOS wrappers
│   ├── GlobalHotKey.swift
│   ├── SelectionReader.swift
│   ├── TextReplacer.swift
│   ├── KeyboardSimulator.swift
│   └── AccessibilityPermission.swift
│
├── UI/
│   ├── CorrectionPanel.swift         // SwiftUI view
│   ├── CorrectionPanelController.swift
│   ├── MenuBarView.swift
│   └── SettingsView.swift
│
├── Storage/
│   ├── KeychainStore.swift
│   └── Preferences.swift
│
└── Tests/
    ├── LanguageDetectorTests.swift
    ├── DiffBuilderTests.swift
    └── OpenAICorrectionServiceTests.swift
```

### Dependency direction

```
App → UI → Core
          ↘ System
          ↘ Storage
```

- Core depends on nothing in System or UI.
- System exposes protocols that Core consumes via dependency injection,
  so Core can be tested with fakes.
- UI composes Core and System; the `CorrectionPanelController` is the
  orchestrator.

### Key interfaces

```swift
// Core
protocol CorrectionService {
    func correct(_ text: String, mode: CorrectionMode) async throws -> CorrectionResult
}

enum CorrectionMode { case polish, translate }

struct CorrectionResult {
    let original: String
    let corrected: String
    let mode: CorrectionMode
}

// System
protocol SelectionReading {
    func readSelection() async throws -> String
}

protocol TextReplacing {
    func replace(with text: String) async throws
}
```

### macOS APIs used

| Concern | API |
|---|---|
| Global hotkey | Carbon `RegisterEventHotKey` |
| Keyboard simulation (`⌘C`, `⌘V`) | `CGEvent.keyboardEvent` |
| Accessibility permission | `AXIsProcessTrustedWithOptions` |
| Pasteboard | `NSPasteboard.general` |
| Secure storage | `Security.framework` (Keychain) |
| Floating panel | `NSPanel` with `.floating` level |

## Data Flow

### Selection read

1. Capture `pasteboard.changeCount` and back up all items and types.
2. Simulate `⌘C` via `CGEvent`.
3. Poll `pasteboard.changeCount` every 10 ms, up to 300 ms.
4. If changeCount changed, read `pasteboard.string(forType: .string)`.
5. If unchanged or string is empty, show a HUD ("Select text first")
   and abort.

### Language detection

- Count characters in the Hangul Syllables block (U+AC00–U+D7A3).
- If Hangul ratio > 30% of non-whitespace characters, mode is
  `.translate`. Otherwise `.polish`.

### Correction call

OpenAI Chat Completions (`POST /v1/chat/completions`):

- Model: `gpt-4o-mini` (default, configurable in Settings).
- `temperature: 0.3`, `max_tokens: 1000`.
- Timeout: 10 s.
- Auth: `Authorization: Bearer <key>` from Keychain.

**Polish prompt:**
```
You are an English writing assistant. Rewrite the given text in fluent,
natural, native-sounding English. Keep the original meaning and tone.
Preserve the register (casual stays casual, formal stays formal).
Return ONLY the corrected sentence. No explanations, no quotes.

Text: {{input}}
```

**Translate prompt:**
```
Translate the following Korean text into fluent, natural English as a
native speaker would write it. Preserve the tone and register.
Return ONLY the English translation. No explanations, no quotes.

Text: {{input}}
```

### Replacement

1. `pasteboard.clearContents()`.
2. `pasteboard.setString(corrected, forType: .string)`.
3. Simulate `⌘V`.
4. Wait 100 ms (allow target app to consume the paste).
5. Restore the backed-up pasteboard items and types.

## UI

### Floating popup

- `NSPanel` with `.floating` level, non-activating, rounded corners.
- Position: near the current mouse cursor, clamped inside the active
  screen's visible frame.
- Dismissable by `Esc`, clicking outside, or the `Cancel` button.
- Auto-focuses the `Replace` button so `Enter` confirms.

Layout:
```
┌──────────────────────────────────────────┐
│ Original                                 │
│ "I want go home"                         │  (secondary text color)
│                                          │
│ Corrected                                │
│ "I want [to] go home"                    │  (diff highlight)
│                                          │
│  [ Replace ↩ ]  [ Copy ⌘C ]  [ Cancel ⎋ ]│
└──────────────────────────────────────────┘
```

### Menu-bar icon

- Static SF Symbol (`text.bubble`).
- Click opens a menu: `Correct Selection`, `Settings…`, `Quit`.

### Settings window

- **API Key** field (masked), Save stores in Keychain; a `Test` button
  sends a 1-token request and reports success or the exact error.
- **Model** picker: `gpt-4o-mini` (default), `gpt-4o`.
- **Hotkey**: v1 displays the current binding (default `⌃⌥C`) as read-only
  text; a key-capture recorder UI is deferred to v1.1. Advanced users can
  edit the binding in UserDefaults directly in the interim.
- **Launch at login** toggle (`SMAppService.mainApp`).

## Error Handling

| Situation | Behavior |
|---|---|
| No selection captured | Toast: "Select text first". No popup. |
| Accessibility not granted | Open System Settings via deep link; show guide window. |
| API key missing | Open Settings with focus on the key field. |
| Network error / timeout (10 s) | Popup shows `Failed: <reason>` + Retry. |
| 401/403 from OpenAI | Open Settings; label "Invalid API key". |
| 429 rate limit | Popup: "Rate limited, try again shortly". |
| Empty response or identical to input | Popup: "Already fluent ✓", no replacement. |
| User dismisses popup | Close popup; pasteboard must be restored. |
| `⌘V` simulation fails (focus lost) | Leave corrected text on pasteboard; toast: "Copied to clipboard". |
| Duplicate hotkey press mid-request | Cancel in-flight request, debounce 200 ms, start anew. |

**Clipboard invariant:** the pasteboard ends every flow in a
deterministic state — either (a) restored to the user's original
contents after a successful replace or a cancel, or (b) left holding
the corrected text when `⌘V` simulation fails, in which case the user
is notified with "Copied to clipboard". No other outcomes are allowed.
Enforce (a) with `defer` at the top-level flow; (b) is reached only
from the explicit paste-failure branch.

## Testing Strategy

### Unit tests (CI-eligible)

- `LanguageDetectorTests` — Korean-only, English-only, mixed, emoji,
  numeric, and whitespace-only inputs.
- `DiffBuilderTests` — token insert, delete, replace, identical.
- `OpenAICorrectionServiceTests` — `URLProtocol` mock verifies
  request URL, method, headers (auth), body shape; asserts response
  parsing and error mapping for 200/401/429/500/network failures.

### Manual QA checklist

For each of: Slack desktop, Notion desktop, Safari `<textarea>`,
Mail.app, VS Code, Terminal, and Stickies, verify:

- English input → Polish → Replace succeeds in place.
- Korean input → Translate → Replace succeeds in place.
- Original pasteboard contents are restored after Replace.
- `Esc` cancels without mutating the source text.
- `Cmd+Z` in the target app undoes the paste cleanly.

### Out of scope for automated tests

`GlobalHotKey`, `KeyboardSimulator`, and the `NSPanel` controller rely
on system state that is impractical to stub in CI; they ship behind
protocols with fakes for Core tests, and real behavior is covered by
the manual checklist above.

## Permissions & Distribution

- **Accessibility**: required at first run; prompted via
  `AXIsProcessTrustedWithOptions` and deep link.
- **Network**: required for OpenAI; no `NSAppTransportSecurity`
  exceptions (TLS only).
- **Keychain**: access group limited to the app's bundle ID.
- Initial distribution: local dev build. Code signing and notarization
  are deferred to a later milestone.

## Implementation Phases

1. **Phase 1 (v1, this spec):** Global hotkey trigger, polish +
   translate modes, floating popup, OpenAI backend, Keychain storage.
2. **Phase 2:** Services menu entry (additive trigger; same core).
3. **Phase 3 (optional):** PopClip-style selection-detection trigger.

## Open Questions

None at spec time. Any ambiguity discovered during implementation must
be resolved against the invariants in this document.
