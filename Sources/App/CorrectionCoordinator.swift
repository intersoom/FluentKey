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
        let service = OpenAICorrectionService(apiKey: apiKey, model: preferences.model)

        let viewModel = CorrectionPanelViewModel(
            onReplace: { [weak self] result in
                self?.panelController.close()
                Task { await self?.replace(with: result) }
            },
            onCopy: { [weak self] result in
                NSPasteboard.general.clearContents()
                NSPasteboard.general.setString(result.corrected, forType: .string)
                self?.panelController.close()
            },
            onCancel: { [weak self] in self?.panelController.close() },
            onRetry: { [weak self] in
                self?.panelController.close()
                self?.trigger()
            }
        )

        panelController.show(viewModel: viewModel, anchor: info.rect)

        do {
            let result = try await service.correct(text, mode: mode)
            if result.corrected == result.original {
                showHUD("Already fluent")
                panelController.close()
                return
            }
            viewModel.state = .ready(result)
        } catch CorrectionError.invalidAPIKey {
            viewModel.state = .failed("Invalid API key. Open Settings to fix.")
        } catch CorrectionError.rateLimited {
            viewModel.state = .failed("Rate limited. Try again shortly.")
        } catch CorrectionError.network(let msg) {
            viewModel.state = .failed("Network error: \(msg)")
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
