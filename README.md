<div align="center">
  <img src="design/AppIcon-v2-preview.png" alt="FluentKey" width="128" height="128" />

  # FluentKey

  **Polish your English instantly with a hotkey, anywhere on macOS.**

  Select awkward English (or Korean), press <kbd>⌃</kbd><kbd>⌥</kbd><kbd>C</kbd>, and FluentKey rewrites it in fluent, natural English using your own OpenAI API key.

  [![Platform](https://img.shields.io/badge/platform-macOS%2013%2B-blue)](#requirements)
  [![Swift](https://img.shields.io/badge/swift-5.9-orange)](#tech-stack)
  [![License](https://img.shields.io/badge/license-MIT-green)](LICENSE)
</div>

---

## Features

- **System-wide hotkey** — <kbd>⌃</kbd><kbd>⌥</kbd><kbd>C</kbd> works in any text field: Slack, iMessage, Notion, browser, terminal.
- **Two correction modes** — *Polish* awkward English into fluent English, or *Translate* Korean directly into fluent English. Mode is detected automatically from the selection.
- **Three style presets** — Casual / Formal / Concise, switchable via <kbd>⌘</kbd><kbd>1</kbd> / <kbd>⌘</kbd><kbd>2</kbd> / <kbd>⌘</kbd><kbd>3</kbd> while the panel is open. Default is Casual (chat tone).
- **Live streaming UX** — first token shows in <500 ms; the corrected text streams in with a caret cue, no "loading…" wait.
- **Diff highlighting** — once the stream finishes, you see exactly what changed (insertions in mode tint, removals struck through).
- **Replace, Copy, Cancel** — <kbd>⏎</kbd> replaces the selection in place, <kbd>⌘</kbd><kbd>C</kbd> copies, <kbd>Esc</kbd> dismisses.
- **Bring your own key** — uses your OpenAI API key directly. Stored in macOS Keychain. No server, no telemetry, no account.

## How it works

1. You highlight some text in any app.
2. You press <kbd>⌃</kbd><kbd>⌥</kbd><kbd>C</kbd>.
3. FluentKey reads your selection (via the macOS Accessibility API), sends it to OpenAI with a tone-tuned prompt, and streams the corrected text into a small floating panel next to your cursor.
4. <kbd>⏎</kbd> writes the new text back into the source app — character-for-character, in the same field.

That's it. There's no menu bar UI to wrestle with, no separate window, no sign-in. The panel is the entire surface area.

## Requirements

- macOS 13 (Ventura) or later
- An [OpenAI API key](https://platform.openai.com/api-keys) (you pay OpenAI directly — typical use is fractions of a cent per correction)
- Xcode 15+ to build from source

## Build from source

There are no pre-built releases yet — install by cloning and building.

```bash
# 1. Clone
git clone https://github.com/intersoom/FluentKey.git
cd FluentKey

# 2. Generate the Xcode project (project.yml → FluentKey.xcodeproj)
brew install xcodegen      # one-time
xcodegen generate

# 3. Build and launch
./run.sh
```

`run.sh` builds in Release, signs with a stable local identity (so macOS remembers your Accessibility grant across rebuilds), installs to `~/Applications/FluentKey.app`, and relaunches it. After the first launch, grant **Accessibility** permission in System Settings → Privacy & Security so FluentKey can read your selection and write the replacement back.

## Configuration

On first launch, FluentKey opens its Settings window:

- **OpenAI API key** — paste yours; stored in Keychain, never written to disk.
- **Model** — defaults to a fast chat model. You can swap to any chat-completion-compatible model on your account.
- **Hotkey** — defaults to <kbd>⌃</kbd><kbd>⌥</kbd><kbd>C</kbd>.
- **Default style** — Casual / Formal / Concise.

After that, FluentKey lives quietly in the menu bar. You only see it when you hit the hotkey.

## Privacy

- Your API key lives in **macOS Keychain**, encrypted at rest by the OS.
- Selections are sent **only to OpenAI**, only when you press the hotkey. Nothing is sent in the background.
- There is **no FluentKey server**. No analytics, no crash reporting, no telemetry.
- The full v2 privacy contract (per-feature toggles for the upcoming learning features) is in [`docs/prd/`](docs/prd/).

## Tech stack

- **Swift 5.9 + SwiftUI** — UI
- **AppKit** — floating panel, system menu integration, hotkey
- **CoreGraphics** — accessibility-API reads/writes for cross-app text exchange
- **OpenAI Chat Completions API** — streaming responses parsed via a small line-buffered SSE parser
- **xcodegen** — single source of truth in `project.yml` (the `.xcodeproj` is generated and gitignored)

## Roadmap

| Version | Status | Highlights |
|---|---|---|
| v1.0 | shipped | Polish + Translate, hotkey, in-place replace |
| Phase 1 | merged on `main` | Style presets (Casual/Formal/Concise), streaming UX, Edit menu shortcuts |
| v2.0 — Learning Loop | design sealed, awaiting product sign-off | Mistake Log, inline "Why this changed" tooltip, per-feature privacy toggles |
| v2.1 — Pattern Insight | design pending | Recurring-mistake detection across the log |
| v2.2 — Active Practice | design pending | Spaced practice on your own past mistakes |

Sealed design specs for every v2.0 surface live in [`design-playground/`](design-playground/) (Markdown spec + companion `.jsx` reference rendering all states in light + dark).

## Development

The repo is small and self-contained:

```
FluentKey/
├── Sources/
│   ├── App/             # AppDelegate, coordinator, lifecycle
│   ├── Core/            # CorrectionService, OpenAI client, SSE parser
│   ├── Storage/         # Preferences, Keychain
│   ├── UI/              # CorrectionPanel, SettingsView
│   └── Resources/       # Assets, Info.plist
├── Tests/               # Unit tests (XCTest)
├── design-playground/   # Sealed design specs + React reference renderings
├── design/              # Icon SVGs and previews
├── docs/prd/            # Product requirements
├── scripts/             # Icon generator, signing setup
├── project.yml          # xcodegen project definition
└── run.sh               # Build, sign, install, relaunch helper
```

Run the test suite:

```bash
xcodebuild -project FluentKey.xcodeproj -scheme FluentKey \
  -destination 'platform=macOS,arch=arm64' test
```

## Contributing

Issues and pull requests are welcome. Before opening a PR for a non-trivial change, please open an issue first so we can align on direction.

For new features, the v2 PRD in [`docs/prd/`](docs/prd/) is the source of truth on scope and product intent. Sealed design specs in [`design-playground/`](design-playground/) define visual and interaction details — please match them rather than re-deriving the design from prose.

## License

[MIT](LICENSE) — do whatever you want, just keep the copyright notice.

## Acknowledgments

- Icon concept inspired by the modern macOS/iOS-18 design language used by tools like Codex and cmux — single bold gradient symbol on a white squircle.
- Built for people who switch between Korean and English all day and want their English to land as naturally as their Korean does.
