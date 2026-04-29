import AppKit
import SwiftUI

@MainActor
final class CorrectionCoordinator {
    private let selectionReader: SelectionReading
    private let textReplacer: TextReplacing
    private let panelController: CorrectionPanelController
    private let preferences: Preferences
    private let secureStore: SecureStore
    private let openSettings: () -> Void
    private let apiKeyKey = "openai_api_key"

    private var currentTask: Task<Void, Never>?
    private var lastTrigger: Date = .distantPast
    private var activeViewModel: CorrectionPanelViewModel?
    private var activeText: String?
    private var activeMode: CorrectionMode?

    /// Whether the Edit > Style submenu should accept a switch right now.
    /// Mirrors the panel-side gate: panel must be visible, mode must be polish,
    /// and the request must not be in-flight.
    var canSwitchStyle: Bool {
        guard let viewModel = activeViewModel else { return false }
        return viewModel.mode == .polish && !viewModel.isBusy
    }

    /// Currently active style, if a panel is showing. Used by the Edit menu
    /// to render the checkmark next to the active item.
    var activeStyle: CorrectionStyle? {
        activeViewModel?.style
    }

    /// External entry point for the Edit > Style menu items. Routes through the
    /// same path as the in-panel preset toggle so behavior stays identical.
    func requestStyleChange(_ newStyle: CorrectionStyle) {
        handleStyleChange(newStyle)
    }

    init(
        selectionReader: SelectionReading,
        textReplacer: TextReplacing,
        panelController: CorrectionPanelController,
        preferences: Preferences,
        secureStore: SecureStore,
        openSettings: @escaping () -> Void
    ) {
        self.selectionReader = selectionReader
        self.textReplacer = textReplacer
        self.panelController = panelController
        self.preferences = preferences
        self.secureStore = secureStore
        self.openSettings = openSettings
    }

    func trigger() {
        NSLog("[FluentKey] trigger()")
        // Debounce duplicate hotkey presses within 200ms.
        if Date().timeIntervalSince(lastTrigger) < 0.2 {
            NSLog("[FluentKey] debounced")
            return
        }
        lastTrigger = Date()

        currentTask?.cancel()
        currentTask = Task { [weak self] in await self?.run() }
    }

    private var didNotifyMissingPermission = false

    private func run() async {
        NSLog("[FluentKey] run() granted=\(AccessibilityPermission.isGranted)")
        guard AccessibilityPermission.isGranted else {
            if !didNotifyMissingPermission {
                didNotifyMissingPermission = true
                showHUD(
                    "FluentKey needs Accessibility permission to read and replace selected text. "
                    + "Open System Settings → Privacy & Security → Accessibility, enable FluentKey, "
                    + "then quit and relaunch the app."
                )
            }
            return
        }
        didNotifyMissingPermission = false

        guard let apiKey = try? secureStore.string(for: apiKeyKey), !apiKey.isEmpty else {
            NSLog("[FluentKey] no api key, opening settings")
            openSettings()
            return
        }

        let info: SelectionInfo
        do {
            info = try await selectionReader.readSelection()
            NSLog("[FluentKey] selection read: \(info.text.count) chars")
        } catch {
            NSLog("[FluentKey] selection read failed: \(error)")
            showHUD("Select text first")
            return
        }

        let text = info.text
        let mode: CorrectionMode = LanguageDetector.detect(text) == .korean ? .translate : .polish
        let style = preferences.lastStyle

        let viewModel = CorrectionPanelViewModel(
            style: style,
            mode: mode,
            onReplace: { [weak self] result in
                self?.panelController.close()
                Task { await self?.replace(with: result) }
            },
            onCopy: { [weak self] result in
                NSPasteboard.general.clearContents()
                NSPasteboard.general.setString(result.corrected, forType: .string)
                self?.panelController.close()
            },
            onCancel: { [weak self] in
                self?.currentTask?.cancel()
                self?.panelController.close()
            },
            onRetry: { [weak self] in
                self?.panelController.close()
                self?.trigger()
            },
            onStyleChange: { [weak self] newStyle in
                self?.handleStyleChange(newStyle)
            }
        )

        activeViewModel = viewModel
        activeText = text
        activeMode = mode

        panelController.show(viewModel: viewModel, anchor: info.rect)
        await runCorrection(
            text: text, mode: mode, style: style, apiKey: apiKey,
            viewModel: viewModel, isRestream: false
        )
    }

    private func handleStyleChange(_ newStyle: CorrectionStyle) {
        guard
            let viewModel = activeViewModel,
            let text = activeText,
            let mode = activeMode,
            let apiKey = try? secureStore.string(for: apiKeyKey),
            !apiKey.isEmpty
        else { return }

        // No-op if the user picked the currently-active preset.
        guard newStyle != viewModel.style else { return }

        preferences.lastStyle = newStyle
        viewModel.style = newStyle

        // From `ready`: enter `restreaming` with the prior corrected text as ghost.
        // From any other state we should not be invoked (shortcuts gated, pills disabled).
        if case .ready(let prior) = viewModel.state {
            viewModel.state = .restreaming(prevCorrected: prior.corrected, partial: "")
        } else {
            viewModel.state = .loading
        }

        currentTask?.cancel()
        currentTask = Task { [weak self] in
            await self?.runCorrection(
                text: text, mode: mode, style: newStyle, apiKey: apiKey,
                viewModel: viewModel, isRestream: true
            )
        }
    }

    private func runCorrection(
        text: String,
        mode: CorrectionMode,
        style: CorrectionStyle,
        apiKey: String,
        viewModel: CorrectionPanelViewModel,
        isRestream: Bool
    ) async {
        let service = OpenAICorrectionService(apiKey: apiKey, model: preferences.model)
        let stream = service.correctStream(text, mode: mode, style: style)
        do {
            for try await event in stream {
                if Task.isCancelled { return }
                switch event {
                case .partial(let partial):
                    if isRestream, case .restreaming(let prev, _) = viewModel.state {
                        viewModel.state = .restreaming(prevCorrected: prev, partial: partial)
                    } else {
                        viewModel.state = .streaming(partial: partial)
                    }
                case .completed(let result):
                    if !isRestream && result.corrected == result.original {
                        showHUD("Already fluent")
                        panelController.close()
                        return
                    }
                    viewModel.state = .ready(result)
                }
            }
        } catch CorrectionError.cancelled {
            return
        } catch CorrectionError.invalidAPIKey {
            viewModel.state = .failed("Invalid API key. Open Settings to fix.")
        } catch CorrectionError.rateLimited {
            viewModel.state = .failed("Rate limited. Try again shortly.")
        } catch CorrectionError.network(let msg) {
            viewModel.state = .failed("Network error: \(msg)")
        } catch CorrectionError.emptyResponse {
            viewModel.state = .failed("Empty response from server.")
        } catch {
            viewModel.state = .failed("Failed: \(error)")
        }
    }

    private func replace(with result: CorrectionResult) async {
        let outcome = await textReplacer.replace(with: result.corrected)
        if case .leftOnClipboard = outcome {
            showHUD("Copied to clipboard")
        }
    }

    private func showHUD(_ message: String) {
        let alert = NSAlert()
        alert.messageText = message
        alert.alertStyle = .informational
        alert.runModal()
    }
}
