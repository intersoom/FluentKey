# FluentKey — Product Requirements Document

| | |
|---|---|
| **Owner** | Soomin |
| **Status** | Draft |
| **Last updated** | 2026-04-21 |
| **Target release** | v1.0 (MVP) |
| **Related docs** | [Design spec](../superpowers/specs/2026-04-21-fluentkey-design.md), [Implementation plan](../superpowers/plans/2026-04-21-fluentkey.md) |

## 1. Summary

FluentKey is a macOS menu-bar utility that rewrites any selected text
into fluent, native-sounding English. A user selects text in any app,
presses a global hotkey, reviews the suggestion in a floating panel,
and confirms the replacement. If the selection is Korean, FluentKey
translates it into fluent English instead of polishing.

## 2. Problem

Non-native English speakers who write in English across many apps
(Slack, email, docs, code comments, social media) repeatedly lose flow
to a three-step loop:

1. Notice a sentence feels awkward.
2. Switch to ChatGPT / Grammarly / DeepL in a browser.
3. Copy the suggestion back into the original app.

This context switch is small but frequent. Existing tools either live
in the browser only (Grammarly free tier), require leaving the current
app (ChatGPT web/app), or are tuned for proofreading grammar rather
than rewriting into natural, native-sounding prose (Grammarly, LanguageTool).

**The gap:** no fast, in-place, system-wide way to turn awkward English
or Korean into a native-sounding English sentence without breaking flow.

## 3. Goals

### User goals

- Finish an English sentence without switching apps.
- Learn from seeing the diff between what the user wrote and a native
  phrasing.
- Translate a Korean draft to fluent English without copy/pasting into
  a translator.

### Product goals

- **Speed:** selection → corrected replacement in under 2 seconds on a
  normal home network.
- **Ubiquity:** works in every app the user writes in — Slack, Notion,
  Mail, Safari, VS Code, Terminal, Stickies.
- **Invisibility:** does nothing unless triggered. No background
  grammar checking, no underlines, no toolbars.

### Non-goals (v1)

- Multi-language support beyond Korean and English.
- Grammar-only linting (Grammarly's core product).
- Cloud sync or history of past corrections.
- Team or org-level dictionaries / style guides.
- Mobile (iOS / iPadOS).
- Local-only / offline model.

## 4. Target users

### Primary persona — "Soomin the bilingual engineer"

- Korean native speaker, works in English daily.
- Writes Slack messages, PR descriptions, design docs, customer emails,
  sometimes in English that a native reader would notice as slightly
  off.
- Comfortable pasting an OpenAI API key, uses macOS 13+.
- Cares about flow; dislikes app-switching for small tasks.

### Secondary persona — "The ESL writer"

- Any non-native English speaker who regularly writes in English on macOS.
- Has an OpenAI account (or is willing to create one).
- Wants a polish pass before sending messages, without opening ChatGPT.

### Who this is NOT for (v1)

- Writers whose work is already fluent and who want only grammar nits —
  Grammarly is a better fit.
- Users who cannot or will not supply an OpenAI API key.
- Windows or Linux users.
- iPhone / iPad users.

## 5. Success metrics

Measured after two weeks of dogfooding by the primary persona, before
any wider release.

| Metric | Target | How measured |
|---|---|---|
| Daily invocations | ≥ 10 / day | local counter in UserDefaults |
| P50 latency (hotkey → panel shown) | ≤ 1.5 s | in-app timing log |
| P95 latency | ≤ 3.0 s | in-app timing log |
| Replace rate (Replace clicks / panel shows) | ≥ 70 % | local counter |
| Crash-free sessions | ≥ 99 % | manual observation (no crash reporter in v1) |
| Apps covered in QA matrix passing | ≥ 6 / 7 | QA doc |

A metric of **< 5 invocations/day after a week** is a signal the
trigger is too slow or the replace rate is too low to justify the flow;
the trigger design (C — PopClip style) becomes a v1.1 priority.

## 6. User stories

### Core flow

1. **As a user**, I can select a sentence in any macOS app, press a
   hotkey, and see a suggested fluent-English rewrite within ~2
   seconds.
2. **As a user**, I can confirm the rewrite with `Enter` and have my
   selection replaced in place.
3. **As a user**, I can reject the rewrite with `Esc` and leave my
   original text untouched.
4. **As a user**, I can copy the rewrite to clipboard without
   replacing, so I can paste elsewhere.

### Translation

5. **As a Korean writer**, when I select a Korean sentence and trigger
   FluentKey, I get a fluent English translation instead of a Korean
   rewrite, without any mode switch.

### Configuration

6. **As a user**, I can paste my OpenAI API key once into Settings and
   have it stored securely in the Keychain.
7. **As a user**, I can verify my API key works without running a real
   correction (Test button in Settings).
8. **As a user**, I can pick between `gpt-4o-mini` and `gpt-4o` from a
   model picker.

### Errors

9. **As a user**, when I trigger FluentKey with no text selected, I
   get a clear hint ("Select text first") instead of nothing or an
   error dialog.
10. **As a user**, when my API key is missing or wrong, I'm taken
    straight to Settings with the right field focused.
11. **As a user**, when the network is down or the API is rate-limited,
    I see a clear message and can retry from the panel.

### Safety

12. **As a user**, I never lose my clipboard contents — whatever was
    on my pasteboard before I triggered FluentKey is there afterwards.
13. **As a user**, my OpenAI API key is never written to disk in
    plaintext or logged.

## 7. Functional requirements

### FR-1 Selection capture
- Trigger: global hotkey, default `⌃⌥C`, reconfigurable via UserDefaults.
- On trigger, FluentKey reads the currently selected text from the
  frontmost app without permanently modifying the user's pasteboard.

### FR-2 Language detection
- Automatic: if the selection contains more than 30 % Hangul
  characters (Unicode block U+AC00–U+D7A3), mode is Translate;
  otherwise Polish.
- No manual mode switch in v1.

### FR-3 Correction
- Calls OpenAI Chat Completions with a deterministic prompt per mode.
- Default model `gpt-4o-mini`; `gpt-4o` selectable in Settings.
- Timeout 10 s.

### FR-4 Review panel
- Floating panel appears near the cursor.
- Shows original (muted), corrected (with word-level diff highlighting
  insertions and deletions), and three actions: Replace (Enter), Copy
  (⌘C), Cancel (Esc).

### FR-5 Replacement
- Replace replaces the original selection in the source app.
- User's pre-existing clipboard contents are restored after the paste
  completes.
- If the paste cannot be delivered (focus was lost), the corrected
  text is left on the clipboard and the user is informed.

### FR-6 Settings
- Masked API key field; stored in macOS Keychain (service
  `com.fluentkey.app`).
- Model picker.
- Current hotkey displayed as read-only text in v1.
- Test button verifies the key by sending a minimal request to OpenAI.

### FR-7 Menu bar presence
- `LSUIElement = true` — no Dock icon.
- Menu-bar icon with a menu: Correct Selection, Settings…, Quit.

### FR-8 Permissions
- On first launch, FluentKey prompts for macOS Accessibility
  permission (required to read the selection and post paste events).
- If the user declines, FluentKey guides them to System Settings via
  deep link and disables the hotkey until permission is granted.

## 8. Non-functional requirements

| Area | Requirement |
|---|---|
| **Platform** | macOS 13 (Ventura) and later. Apple silicon and Intel. |
| **Latency** | P50 ≤ 1.5 s, P95 ≤ 3.0 s (hotkey → panel showing correction). |
| **Security** | API key stored only in Keychain. No plaintext logs of keys, prompts, or responses in production builds. |
| **Privacy** | Selected text is sent only to OpenAI's API. No third-party analytics in v1. No telemetry. |
| **Reliability** | Clipboard is returned to its prior state on every exit path except explicit paste failure, which is user-visible. |
| **Accessibility** | Panel uses system materials and respects dynamic type and reduced-motion settings. Full keyboard operation (Enter / Esc / ⌘C). |
| **Internationalization** | UI copy is English-only in v1. Korean / English input is auto-handled. |
| **Distribution** | Personal dev build for v1. Notarization + signed distribution deferred. |

## 9. User flow

### Happy path (English polish)

1. User drags to select "I want go home" in Slack.
2. User presses `⌃⌥C`.
3. FluentKey backs up the pasteboard, simulates `⌘C`, detects English,
   calls OpenAI.
4. Within 1–2 seconds, a floating panel appears near the cursor:
   - Original: "I want go home" (muted)
   - Corrected: "I want **to** go home" (inserted word highlighted)
   - Buttons: [Replace] [Copy] [Cancel]
5. User presses `Enter`.
6. Selection is replaced in Slack; clipboard is restored.

### Happy path (Korean translate)

1. User selects "집에 가고 싶어" in Notion.
2. User presses `⌃⌥C`.
3. FluentKey detects Korean, calls OpenAI with the translate prompt.
4. Panel shows English translation "I want to go home".
5. User presses `Enter`; Korean text is replaced with the English
   translation in Notion.

### First-run

1. User launches FluentKey.app from Finder.
2. macOS shows the Accessibility permission dialog; user grants.
3. User clicks the menu-bar icon → Settings.
4. User pastes OpenAI key, clicks Test → "API key works."
5. User clicks Save. Settings window closes.
6. User tries the hotkey in any app.

### Error paths

- **No selection**: HUD "Select text first"; no panel.
- **Bad API key**: panel shows "Invalid API key"; Settings opens.
- **Rate limit**: panel shows "Rate limited, try again shortly";
  Retry button.
- **Network down**: panel shows "Network error: <reason>"; Retry.
- **Paste failed**: HUD "Copied to clipboard"; user can paste
  manually.

## 10. Scope

### In scope (v1)

- Global hotkey trigger.
- Auto language detection (Korean vs English).
- Polish + Translate modes.
- Floating review panel with diff.
- In-place replacement via clipboard paste.
- API key management (Keychain, Test button).
- Model picker (`gpt-4o-mini`, `gpt-4o`).
- macOS 13+ menu-bar app.

### Out of scope (v1)

- macOS Services menu entry.
- PopClip-style floating selection button.
- Hotkey rebinding UI (displayed only).
- Languages other than Korean and English.
- Local / offline models.
- Streaming UI.
- Correction history.
- Team accounts, style guides, glossaries.
- iOS, iPadOS, Windows, Linux.
- Code signing, notarization, public distribution.

### Planned for later

- **v1.1:** hotkey rebinding UI, usage metrics dashboard, macOS Services
  entry as an additive trigger.
- **v2:** PopClip-style trigger (floating button on selection),
  correction history, multiple style presets (casual / formal /
  concise).

## 11. Assumptions

- The user has or can obtain an OpenAI API key and is willing to pay
  for the usage they generate.
- The user is running macOS 13 or later.
- The user can grant Accessibility permission to a non-notarized dev
  build (in personal / dev mode).
- `gpt-4o-mini` latency is acceptable for single-sentence corrections
  (empirically ~0.8–1.5 s for a short English sentence).
- Most apps used by the primary persona respect `⌘V` for pasting —
  i.e., standard text input fields.

## 12. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| OpenAI latency spikes break the "under 2 s" feel | Daily users churn | Keep default model as the faster `gpt-4o-mini`; timeout at 10 s with clear messaging |
| Pasteboard restore fails, user loses clipboard content | Trust loss | Snapshot restore is guarded by `defer`; end-to-end QA covers it |
| Accessibility permission is opaque to users | Onboarding drop-off | Deep-link to the exact Settings panel; show an explainer window |
| An app's text input rejects `⌘V` or loses focus mid-paste | Replacement silently fails | Detect and surface via "Copied to clipboard" toast instead of silent failure |
| API key leakage via logs or crash reports | Security incident | Never log the key; Keychain-only storage; no crash reporter in v1 |
| User selects a very long passage (> token budget) | Truncated / invalid output | Enforce a client-side character cap (e.g. 5,000 chars) and surface an error if exceeded |

## 13. Dependencies

- **OpenAI API** — sole backend for corrections in v1.
- **macOS Accessibility APIs** — for selection read and paste injection.
- **macOS Keychain** — API key storage.
- **OpenAI Swift client** — none; direct `URLSession` call to keep the
  dependency surface zero.
- **Build tooling** — XcodeGen (dev dependency only, not shipped).

## 14. Open questions

None that block the v1 implementation. The following are intentionally
deferred:

- Whether to add anonymous telemetry (opt-in) after v1 to validate the
  success metrics.
- Whether Anthropic Claude should be a selectable backend alongside
  OpenAI in v1.1.
- Whether the 30 % Hangul threshold for translate-mode detection is
  the right cutoff — revisit after first real usage.

## 15. Release checklist

- [ ] All functional requirements above verified on the QA matrix.
- [ ] P50 and P95 latency measured and within targets on the owner's
      machine over one week.
- [ ] Clipboard restore verified in every app in the matrix.
- [ ] API key storage verified not to appear in binary strings.
- [ ] Two-week dogfood period completed; success metrics collected.
- [ ] Retrospective documented; v1.1 scope decided.
